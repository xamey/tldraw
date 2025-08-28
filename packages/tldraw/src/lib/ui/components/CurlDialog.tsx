import type { TLParentId, TLShapeId } from '@tldraw/editor'
import { toRichText, useEditor } from '@tldraw/editor'
import { useState } from 'react'
import { TLUiDialogProps } from '../context/dialogs'
import { useTranslation } from '../hooks/useTranslation/useTranslation'
import { TldrawUiButton } from './primitives/Button/TldrawUiButton'
import { TldrawUiButtonLabel } from './primitives/Button/TldrawUiButtonLabel'
import {
	TldrawUiDialogBody,
	TldrawUiDialogFooter,
	TldrawUiDialogHeader,
	TldrawUiDialogTitle,
} from './primitives/TldrawUiDialog'
import { TldrawUiInput } from './primitives/TldrawUiInput'

export function CurlDialog({ onClose }: TLUiDialogProps) {
	const editor = useEditor()
	const msg = useTranslation()
	const [url, setUrl] = useState('')
	const [intervalSec, setIntervalSec] = useState('5')

	const create = () => {
		const sec = Math.max(1, Number.isFinite(Number(intervalSec)) ? Number(intervalSec) : 5)
		const center = editor.getViewportPageBounds().center

		const frameId = editor.createShape({
			type: 'frame',
			x: center.x - 200,
			y: center.y - 120,
			props: { w: 400, h: 240, name: 'curl' },
			meta: { curl: { url, intervalMs: sec * 1000, method: 'GET' } },
		}).id as TLShapeId

		// Add three text children inside the frame
		const padding = 12
		const urlText = editor.createShape({
			type: 'text',
			parentId: frameId as TLParentId,
			x: 0 + padding,
			y: 0 + padding,
			props: {
				richText: toRichText(`URL: ${url}`),
				color: 'black',
				size: 'm',
				font: 'draw',
			},
		}).id as TLShapeId

		const intervalText = editor.createShape({
			type: 'text',
			parentId: frameId as TLParentId,
			x: 0 + padding,
			y: 30 + padding,
			props: {
				richText: toRichText(`Interval: ${sec}s`),
				color: 'black',
				size: 'm',
				font: 'draw',
			},
		}).id as TLShapeId

		const responseText = editor.createShape({
			type: 'text',
			parentId: frameId as TLParentId,
			x: 0 + padding,
			y: 60 + padding,
			props: {
				richText: toRichText('Response: (waiting...)'),
				color: 'black',
				size: 'm',
				font: 'draw',
				autoSize: false,
				w: 400 - padding * 2,
			},
		}).id as TLShapeId

		editor.updateShapes([
			{
				id: frameId,
				type: 'frame',
				props: { name: 'curl' },
				meta: {
					curl: {
						url,
						intervalMs: sec * 1000,
						method: 'GET',
						urlTextId: urlText,
						intervalTextId: intervalText,
						responseTextId: responseText,
					},
				} as any,
			},
		])

		onClose()
	}

	return (
		<>
			<TldrawUiDialogHeader>
				<TldrawUiDialogTitle>{msg('curl-dialog.title') ?? 'Curl'}</TldrawUiDialogTitle>
			</TldrawUiDialogHeader>
			<TldrawUiDialogBody>
				<div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
					<label>
						<div>{msg('curl-dialog.url') ?? 'URL'}</div>
						<TldrawUiInput
							value={url}
							onValueChange={setUrl}
							placeholder="https://api.example.com"
						/>
					</label>
					<label>
						<div>{msg('curl-dialog.interval') ?? 'Interval (seconds)'}</div>
						<TldrawUiInput value={intervalSec} onValueChange={setIntervalSec} placeholder="5" />
					</label>
				</div>
			</TldrawUiDialogBody>
			<TldrawUiDialogFooter className="tlui-dialog__footer__actions">
				<TldrawUiButton type="normal" onClick={onClose}>
					<TldrawUiButtonLabel>{msg('embed-dialog.cancel')}</TldrawUiButtonLabel>
				</TldrawUiButton>
				<TldrawUiButton type="primary" disabled={!url} onClick={create}>
					<TldrawUiButtonLabel>{msg('curl-dialog.create') ?? 'Create'}</TldrawUiButtonLabel>
				</TldrawUiButton>
			</TldrawUiDialogFooter>
		</>
	)
}

export default CurlDialog
