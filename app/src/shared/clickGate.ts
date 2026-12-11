/** 더블클릭이면 double만, 아니면 delayMs 뒤 single 1회 */
export function createClickGate(o: { delayMs?: number; onSingle: () => void; onDouble: () => void }) {
  let timer: ReturnType<typeof setTimeout> | undefined
  return {
    click(): void {
      if (timer !== undefined) {
        clearTimeout(timer)
        timer = undefined
        o.onDouble()
        return
      }
      timer = setTimeout(() => { timer = undefined; o.onSingle() }, o.delayMs ?? 250)
    }
  }
}
