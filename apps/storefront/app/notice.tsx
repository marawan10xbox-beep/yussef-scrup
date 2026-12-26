import { useShop, useLists, update } from './shop'
export function Notice() {
  const { tr } = useShop()
  const error = useLists((s) => s.error),
    state = useLists((s) => !!s.state)
  if (!error) return null
  return (
    <div className="notice shop-error" role="alert">
      {error === '409'
        ? tr(
            'حصل تعارض. راجع التوفر والكوبون والتكلفة قبل المحاولة.',
            'Conflict. Check availability, coupon and totals before retrying.',
          )
        : error === '400'
          ? tr('راجع البيانات المدخلة وصيغة الملف.', 'Check your entries and file format.')
          : error === '401'
            ? tr(
                'راجع بيانات الدخول أو افتح جلسة جديدة.',
                'Check your sign-in details or refresh your session.',
              )
            : error === '429'
              ? tr('استنى دقيقة وجرب تاني.', 'Wait a minute and retry.')
              : tr(
                  'تعذّر إتمام العملية. راجع طلباتك قبل التكرار.',
                  'Request failed. Check your orders before retrying.',
                )}{' '}
      <button
        className="under"
        onClick={() => (state ? useLists.setState({ error: '' }) : void update())}
      >
        {state ? tr('إغلاق', 'Dismiss') : tr('حاول تاني', 'Retry')}
      </button>
    </div>
  )
}
