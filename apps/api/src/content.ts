import { z } from 'zod'
import { timestamp } from '@ye/shared'
import {
  Controller,
  Get,
  Put,
  Req,
  Inject,
  Injectable,
  NotFoundException,
  ConflictException,
  Res,
} from '@nestjs/common'
import { ApiBody, ApiCookieAuth, ApiHeader, ApiOkResponse, ApiParam } from '@nestjs/swagger'
import type { Request, Response } from 'express'
import { snapshot, publishedSnapshot, type Snapshot } from '@ye/contracts'
import { Store } from './store'
import { schemas } from './domain'
import { Identity } from './auth'
import { demo } from './env'
import { jsonSchema } from './openapi'
const cacheKey = 'ye:home'
@Injectable()
export class ContentService {
  constructor(@Inject(Store) private db: Store) {}
  async history() {
    const c = this.db.scope('content'),
      current = await c.repo('pages').get('home')
    return {
      published: current?.published,
      at: current?.scheduled?.at,
      revisions: await c
        .repo('revisions')
        .find({ 'data.pageId': 'home' }, 40, 0, { 'data.revision': -1 }),
    }
  }
  private async release(v: import('./domain').Data<'pages'>) {
    if (v?.scheduled && Date.parse(v.scheduled.at) <= Date.now()) {
      const scheduled = v.scheduled
      const admin = await this.db.scope('identity').repo('admins').get(scheduled.actor)
      const user = await this.db.scope('identity').repo('users').get(scheduled.actor)
      const groups = await Promise.all(
        (admin?.roles ?? []).map((code) => this.db.scope('identity').repo('roles').get(code)),
      )
      if (!user?.enabled || !groups.some((r) => r?.permissions.includes('cms-publish'))) return
      try {
        await this.save(
          { revision: v.revision, content: scheduled.content, demo },
          true,
          scheduled.actor,
          'schedule',
          undefined,
          true,
        )
      } catch (e) {
        if (!(e instanceof ConflictException)) throw e
      }
      return true
    }
  }
  async load(draft = false) {
    const repo = this.db.scope('content').repo('pages')
    let row = await repo.row('home')
    if (row && (await this.release(schemas.pages.parse(row.data)))) row = await repo.row('home')
    if (!row || (row.demo && !demo)) throw new NotFoundException()
    const value = schemas.pages.parse(row.data)
    if (!draft) {
      const cached = await this.db.redis.get(cacheKey)
      if (cached) {
        const parsed = snapshot.safeParse(JSON.parse(cached))
        if (parsed.success && parsed.data.revision === value.revision && parsed.data.demo === row.demo)
          return parsed.data
      }
    }
    const content = draft ? value.draft : value.published
    if (!content) throw new NotFoundException()
    const output = snapshot.parse({ revision: value.revision, content, demo: row.demo })
    if (!draft) await this.db.redis.set(cacheKey, JSON.stringify(output), 'EX', 300)
    return output
  }
  async published() {
    const page = await this.load()
    const now = Date.now()
    const s = page.content.site?.seasonal
    const scheduled = (await this.db.scope('content').repo('pages').get('home'))?.scheduled
    let nextStart = [
      s?.start,
      s?.end,
      scheduled?.at,
      page.content.site?.popup?.start,
      page.content.site?.popup?.end,
    ]
      .filter((d): d is string => !!d && Date.parse(d) > now)
      .sort()[0]
    const active = s && Date.parse(s.start) <= now && Date.parse(s.end) > now
    const site = page.content.site
      ? {
          ...page.content.site,
          seasonal: undefined,
          popup:
            page.content.site.popup &&
            Date.parse(page.content.site.popup.start) <= now &&
            Date.parse(page.content.site.popup.end) > now
              ? page.content.site.popup
              : undefined,
        }
      : undefined
    const sections = page.content.sections.filter((s) => {
      if (!s.enabled || (s.end && Date.parse(s.end) <= now)) return false
      if (s.start && Date.parse(s.start) > now) {
        if (!nextStart || Date.parse(s.start) < Date.parse(nextStart)) nextStart = s.start
        return false
      }
      return true
    })
    return {
      ...page,
      nextStart,
      content: { ...page.content, site, theme: active ? s.theme : page.content.theme, sections },
    }
  }
  async save(
    input: Snapshot,
    publish: boolean,
    actor: string,
    requestId: string,
    at?: string | null,
    release = false,
  ) {
    const revision = input.revision + 1
    const result = await this.db.transaction(async (tx) => {
      const repo = this.db.scope('content').repo('pages', tx)
      const current = await repo.get('home')
      const row = await repo.row('home')
      if (!current || !row || (row.demo && !demo)) throw new NotFoundException()
      if (current.revision !== input.revision) throw new ConflictException()
      const next = {
        ...current,
        revision,
        scheduled:
          publish || at === null
            ? undefined
            : at
              ? { at, actor, content: input.content }
              : current.scheduled,
        draft: release ? current.draft : input.content,
        published: publish ? input.content : current.published,
      }
      await this.db.linkMedia(input.content, tx)
      if (!(await this.db.savePage(next, input.revision, tx))) throw new ConflictException()
      if (publish)
        await this.db
          .scope('content')
          .repo('revisions', tx)
          .create(
            'home-' + revision,
            { pageId: 'home', revision, content: input.content, actorId: actor },
            row.demo,
          )
      await this.db.audit(
        actor,
        publish ? 'publish' : at ? 'schedule' : at === null ? 'unschedule' : 'draft',
        'home',
        requestId,
        tx,
      )
      return { ...input, demo: row.demo, revision }
    })
    await this.db.redis.del(cacheKey)
    return result
  }
}
@Controller()
export class PageController {
  constructor(
    @Inject(ContentService) private pages: ContentService,
    @Inject(Identity) private auth: Identity,
  ) {}
  @Get('page')
  @ApiOkResponse({ schema: jsonSchema(publishedSnapshot) })
  published() {
    return this.pages.published()
  }
  @Get('admin/history')
  async history(@Req() req: Request) {
    await this.auth.require(req, 'cms-read')
    return this.pages.history()
  }
  @Get('admin/page')
  @ApiCookieAuth()
  @ApiOkResponse({ schema: jsonSchema(snapshot) })
  async draft(@Req() req: Request) {
    await this.auth.require(req, 'cms-read')
    return this.pages.load(true)
  }
  @Put('admin/page/:mode')
  @ApiParam({ name: 'mode', enum: ['draft', 'publish', 'schedule'] })
  @ApiCookieAuth()
  @ApiBody({ schema: jsonSchema(snapshot) })
  @ApiOkResponse({ schema: jsonSchema(snapshot) })
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  async save(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const { id } = await this.auth.require(req, 'cms-publish')
    const mode = req.params.mode
    if (mode === 'schedule') {
      const { at, input } = z
        .strictObject({
          at: timestamp.refine((t) => Date.parse(t) > Date.now()).nullable(),
          input: snapshot,
        })
        .parse(req.body)
      return this.pages.save(input, false, id, res.locals.id, at)
    }
    if (mode !== 'draft' && mode !== 'publish') throw new NotFoundException()
    return this.pages.save(snapshot.parse(req.body), mode === 'publish', id, res.locals.id)
  }
}
