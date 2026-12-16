// Following someone: everyone sends the middle of their view, not the corner,
// because windows have different sizes. The follower puts that middle into the middle of its own window.
export function useViewportSync(offset: Ref<{ x: number, y: number }>, scale: Ref<number>) {
  const { showViewport, followedViewport } = usePresence()

  watch([offset, scale], () => {
    const x = (window.innerWidth / 2 - offset.value.x) / scale.value
    const y = (window.innerHeight / 2 - offset.value.y) / scale.value
    showViewport(x, y, scale.value)
  }, { immediate: true })

  watch(followedViewport, (viewport) => {
    if (!viewport) return
    scale.value = viewport.scale
    offset.value = {
      x: window.innerWidth / 2 - viewport.x * viewport.scale,
      y: window.innerHeight / 2 - viewport.y * viewport.scale,
    }
  }, { immediate: true })
}
