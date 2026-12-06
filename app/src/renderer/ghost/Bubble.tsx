export function Bubble({ children }: { children: React.ReactNode }): JSX.Element {
  return (
    <div className="bubble" data-hit>
      {children}
    </div>
  )
}
