import { memo, useId, useState } from 'react'

const curls = [
  [103, 211, 39, -24],
  [92, 164, 40, 19],
  [104, 122, 33, -10],
  [133, 104, 45, 12],
  [174, 77, 40, -25],
  [205, 79, 53, 24],
  [259, 60, 41, 32],
  [295, 74, 55, -17],
  [351, 63, 43, 16],
  [398, 94, 48, 8],
  [446, 116, 38, -4],
  [457, 169, 48, -15],
  [453, 215, 36, -40],
  [127, 151, 41, -33],
  [163, 118, 49, 19],
  [216, 106, 45, -32],
  [263, 101, 44, -6],
  [321, 109, 49, 12],
  [368, 117, 38, -36],
  [417, 144, 39, 17],
  [188, 133, 39, -20],
  [240, 131, 35, 2],
  [292, 141, 33, 6],
  [346, 126, 33, -9],
]
const rim = 'M104 248C112 221 238 214 256 249C270 276 251 342 205 351C133 365 99 314 104 248Z'
function Portrait() {
  const id = 'boy' + useId().replace(/[^a-z0-9]/gi, '')
  const paint = (name: string) => 'url(#' + id + name + ')'
  return (
    <svg viewBox="0 0 560 546" aria-hidden="true" fill="none">
      <defs>
        {Object.entries({
          skin: ['#ffcd8d', '#ef9b5f', '#ba5433'],
          hair: ['#704332', '#3a211b', '#190e10'],
          blush: ['#eb603d', '#f66c45', '#ed7540'],
          ear: ['#9a3925', '#dc6639', '#ffa363'],
          white: ['#fff', '#fff8eb', '#d8bba9'],
          iris: ['#e79236', '#78401e', '#231314'],
          nose: ['#ffc481', '#f08b53', '#bf5132'],
          knit: ['#fffaf0', '#f3e0be', '#c79a70'],
          finger: ['#ffcf94', '#f69b5e', '#aa4224'],
        }).map(([name, [a, b, c]]) => (
          <radialGradient
            key={name}
            id={id + name}
            cx={name === 'iris' ? '53%' : '38%'}
            cy={name === 'iris' ? '80%' : '35%'}
            r={name === 'skin' ? '67%' : '66%'}
          >
            <stop stopColor={a} />
            <stop offset=".63" stopColor={b} stopOpacity={name === 'blush' ? 0.42 : 1} />
            <stop offset="1" stopColor={c} stopOpacity={name === 'blush' ? 0 : 1} />
          </radialGradient>
        ))}
        <linearGradient id={id + 'glass'} x2=".36" y2="1">
          <stop stopColor="#3c89b8" stopOpacity=".26" />
          <stop offset=".44" stopColor="#d9fdff" stopOpacity=".05" />
          <stop offset="1" stopColor="#fff" stopOpacity=".26" />
        </linearGradient>
        <linearGradient id={id + 'frame'} x2=".15" y2="1">
          <stop stopColor="#484343" />
          <stop offset=".19" stopColor="#131519" />
          <stop offset=".8" stopColor="#211c1d" />
          <stop offset="1" stopColor="#4d3127" />
        </linearGradient>
      </defs>
      <g className="body">
        <path d="M85 570 Q107 465 214 450L359 446 Q475 463 482 570" fill={paint('knit')} />
        <path d="M230 393L225 454Q278 528 342 449L329 390" fill={paint('nose')} />
        <path
          d="M205 447Q271 523 355 439L371 458Q289 559 189 466Z"
          fill={paint('knit')}
          stroke="#ceaa82"
          strokeWidth="3"
        />
        <path
          d="M201 454Q279 542 361 450"
          stroke="#ae8764"
          strokeDasharray="2 4"
          strokeWidth="12"
          opacity=".32"
        />
        <path d="M388 478Q423 498 419 552L433 551Q438 505 388 478" fill="#ad8659" opacity=".4" />
        <path d="M345 510q-17-17-22-3t21 20q28-13 16-24t-15 7" fill="#ff572f" />
        <g transform="rotate(5 280 300)">
          <g className="head">
            <path d="M100 288Q22 57 266 52T450 305" fill="#221412" />
            {[0, 1].map((i) => (
              <g key={i} transform={i ? 'translate(560) scale(-1 1)' : undefined}>
                <ellipse cx="105" cy="309" rx="44" ry="50" fill={paint('skin')} />
                <path d="M91 330C42 274 125 248 105 332Q92 299 91 330" fill={paint('ear')} />
              </g>
            ))}
            <path
              d="M106 237C106 137 175 97 282 96C393 95 460 165 450 260Q446 278 454 307C468 394 367 451 278 451C181 451 87 390 103 301Q109 274 106 237"
              fill={paint('skin')}
            />
            <path
              d="M107 244C142 253 106 176 174 169Q235 172 266 156Q299 191 336 158Q423 146 450 249L443 121L112 114Z"
              fill="#af4826"
              opacity=".33"
            />
            {curls.map(([x, y, r, a], i) => (
              <g
                key={i}
                transform={'translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + r / 46 + ')'}
              >
                <path
                  d="M-37 20C-63-28-14-61 23-39C62-17 39 52-4 45C-26 44-29 26-37 20Z"
                  fill={paint('hair')}
                />
                <path d="M-33 5C-33-34 16-42 21-7C8-28-21-28-33 5" fill="#cb8960" opacity=".25" />
                <path d="M21-23C74 16-1 61-15 21C6 44 48 12 21-23" fill="#190c10" opacity=".52" />
              </g>
            ))}
            <path
              d="M238 125C244 186 182 197 192 157Q176 185 202 194Q252 202 263 146M386 96Q423 120 443 90Q442 135 386 120"
              fill="#281512"
            />
            {[-1, 1].map((side, i) => (
              <g key={side} transform={'translate(' + (280 + side * 87) + ' 283)'}>
                <ellipse cx={side * 17} cy="65" rx="66" ry="39" fill={paint('blush')} opacity=".68" />
                {[0, 1, 2, 3].map((n) => (
                  <circle
                    key={n}
                    cx={side * (13 + n * 9)}
                    cy={53 + (n % 2) * 10}
                    r={n % 2 ? 2 : 3}
                    fill="#ae4926"
                    opacity=".6"
                  />
                ))}
                <path
                  d={
                    i
                      ? 'M-37-69Q-8-105 34-91Q48-84 43-77Q36-74 25-78Q-4-87-37-63Z'
                      : 'M-44-69Q-27-96 14-87Q38-80 35-69Q32-62 18-69Q-6-80-44-64'
                  }
                  fill="#341916"
                />
                <g className={i ? 'eye wink' : 'eye'}>
                  <ellipse rx="49" ry="43" cy="4" fill="#9b3827" opacity=".3" />
                  <ellipse rx="48" ry="42" fill={paint('white')} />
                  <g className="pupil">
                    <circle
                      r="34"
                      cx={-side * 5}
                      fill={paint('iris')}
                      stroke="#321813"
                      strokeWidth="3"
                    />
                    <circle r="25" cy="-3" cx={-side * 5} fill="#170e11" />
                    <circle r="10" cx="-12" cy="-16" fill="white" />
                    <circle r="4.8" cx="12" cy="8" fill="#fff5de" />
                  </g>
                  <path d="M-48-1C-47-56 39-64 48-4C28-51-30-48-48-1" fill="#361912" />
                </g>
                {i === 1 && (
                  <path
                    className="closed"
                    opacity="0"
                    d="M-34 5Q-5-23 38 0"
                    stroke="#37170c"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                )}
              </g>
            ))}
            <ellipse cx="280" cy="333" rx="23" ry="13" fill="#ba4829" opacity=".55" />
            <ellipse cx="280" cy="325" rx="23" ry="16" fill={paint('nose')} />
            <ellipse cx="274" cy="319" rx="8" ry="4" fill="#ffd399" opacity=".75" />
            <g className="smile">
              <path d="M222 366Q275 389 336 357C328 413 259 434 222 366" fill="#651d1a" />
              <path d="M247 395Q289 373 311 396Q280 423 247 395" fill="#ee6956" />
              <path
                d="M228 369Q275 389 330 362Q318 387 283 387L280 381L278 388Q241 387 228 369"
                fill="#fffdf2"
              />
              <path
                d="M218 373Q216 361 231 363M328 354Q343 350 342 364"
                stroke="#a84428"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
            <g className="glasses">
              <path
                className="bridge"
                d="M257 265Q279 249 303 265"
                stroke={'var(--rim, ' + paint('frame') + ')'}
                strokeWidth="16"
                strokeLinecap="round"
              />
              {[0, 1].map((i) => (
                <g key={i} transform={i ? 'translate(560) scale(-1 1)' : undefined}>
                  <path className="arm" d="M109 243L80 249Q73 268 86 284L111 277Z" fill="#19171a" />
                  <path
                    className="arm"
                    d="M89 257h9"
                    stroke="#f2c578"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <path
                    className="lens"
                    d={rim}
                    stroke="#7e341e"
                    strokeOpacity=".26"
                    strokeWidth="18"
                    transform="translate(1 7)"
                    fill={paint('glass')}
                  />
                  <path
                    className="outline-frame"
                    d={rim}
                    pathLength="1"
                    stroke={'var(--rim, ' + paint('frame') + ')'}
                    strokeWidth="var(--thickness,15)"
                    strokeLinecap="round"
                  />
                  <path
                    className="glint"
                    d="M122 241Q172 219 227 232M119 258Q148 241 165 244M137 320L149 308"
                    stroke="#fff"
                    opacity=".61"
                    strokeLinecap="round"
                    strokeWidth="4"
                  />
                </g>
              ))}
            </g>
          </g>
        </g>
        <g className="hand">
          <path
            d="M62 559Q12 526 36 373L110 370Q111 430 152 460Q180 514 162 559Z"
            fill={paint('knit')}
          />
          <path
            d="M46 373C41 341 22 310 35 274C49 236 73 213 113 214C139 213 138 236 116 238C84 239 66 260 79 289L89 315Q98 316 108 290C115 270 136 278 129 298C123 323 103 340 102 376Z"
            fill={paint('finger')}
          />
          <path
            d="M30 287C28 267 51 249 75 257Q99 268 85 280C75 288 63 266 49 291Q35 304 30 287Z"
            fill={paint('finger')}
          />
          <path
            d="M29 305C28 284 56 272 79 285C97 295 82 310 67 304Q59 299 48 314Q34 322 29 305Z"
            fill={paint('finger')}
          />
          <path
            d="M37 329C32 316 46 299 69 306C87 311 83 326 69 327Q57 325 49 335Q40 339 37 329Z"
            fill={paint('finger')}
          />
          <path
            d="M38 359Q82 349 124 375L115 413Q78 393 25 401Z"
            fill={paint('knit')}
            stroke="#e8c7a4"
            strokeWidth="2"
          />
          <path
            d="M37 379Q74 370 118 393"
            stroke="#b48a61"
            opacity=".3"
            strokeDasharray="2 5"
            strokeWidth="28"
          />
        </g>
      </g>
    </svg>
  )
}

export const Mascot = memo(function Mascot() {
  const [failed, fail] = useState(false)
  return (
    <div data-mascot="" aria-hidden="true">
      {failed ? (
        <Portrait />
      ) : (
        <img
          width={1120}
          height={1092}
          alt=""
          fetchPriority="high"
          src="/mascot.webp"
          onError={() => fail(true)}
        />
      )}
    </div>
  )
})
