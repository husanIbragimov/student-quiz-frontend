/** The page a bot link opens: t_<quiz code>[_<referral code>] is a quiz, the rest is home. */
export function startRoute(param?: string): string {
  const quiz = /^t_([A-Za-z0-9]{10})(_[A-Za-z0-9]{8})?$/.exec(param ?? '')
  return quiz ? `/q/${quiz[1]}` : '/'
}
