import {
	TLFrameShape,
	TLShapeId,
	toRichText,
	useEditor,
	useReactor,
	useValue,
} from '@tldraw/editor'
import { useEffect, useRef } from 'react'

type CurlMeta = {
	url: string
	intervalMs: number
	method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
	urlTextId?: TLShapeId
	intervalTextId?: TLShapeId
	responseTextId?: TLShapeId
}

export function CurlPoller() {
	const editor = useEditor()
	const timers = useRef<Record<string, number>>({})

	const pageShapeIds = useValue('page-shapes', () => editor.getCurrentPageShapeIds(), [editor])

	// Watch for changes to shapes and (re)start timers for frames with curl meta
	useReactor('curl-poller', () => {
		const ids = editor.getCurrentPageShapeIds()
		const frames = Array.from(ids)
			.map((id) => editor.getShape(id))
			.filter((s): s is TLFrameShape => Boolean(s && s.type === 'frame'))

		const activeFrameIds = new Set<string>()
		for (const frame of frames) {
			const meta = (frame as any).meta as { curl?: CurlMeta } | undefined
			const cfg = meta?.curl
			if (!cfg || !cfg.url) continue
			activeFrameIds.add(frame.id)

			if (!timers.current[frame.id]) {
				const interval = Math.max(1000, cfg.intervalMs || 5000)
				const tick = async () => {
					// Re-read curl meta each tick in case ids were set after creation
					const latestFrame = editor.getShape(frame.id) as TLFrameShape | undefined
					const latestCfg = (latestFrame as any)?.meta?.curl as CurlMeta | undefined
					if (!latestCfg || !latestCfg.url) return

					try {
						const res = await fetch(latestCfg.url, { method: latestCfg.method || 'GET' })
						const text = await res.text()
						const targetId = latestCfg.responseTextId
						if (targetId) {
							const shape = editor.getShape(targetId)
							if (shape && shape.type === 'text') {
								editor.updateShapes([
									{
										id: targetId,
										type: 'text',
										props: {
											richText: toRichText(`Response: ${truncate(text, 2000)}`),
											autoSize: false,
										},
									} as any,
								])
							}
						}
					} catch (e) {
						const targetId = latestCfg?.responseTextId
						if (targetId) {
							const shape = editor.getShape(targetId)
							if (shape && shape.type === 'text') {
								editor.updateShapes([
									{
										id: targetId,
										type: 'text',
										props: { richText: toRichText(`Response: error`), autoSize: false },
									} as any,
								])
							}
						}
					}
				}
				// fire immediately and then on interval
				tick()
				timers.current[frame.id] = window.setInterval(tick, interval) as unknown as number
			}
		}

		// Clean up timers for frames that no longer exist or removed meta
		Object.keys(timers.current).forEach((id) => {
			if (!activeFrameIds.has(id)) {
				clearInterval(timers.current[id] as unknown as number)
				delete timers.current[id]
			}
		})
	})

	useEffect(() => {
		return () => {
			Object.values(timers.current).forEach((h) => clearInterval(h as unknown as number))
			timers.current = {}
		}
	}, [])

	return null
}

function truncate(s: string, n: number) {
	if (s.length <= n) return s
	return s.slice(0, n - 1) + '…'
}
