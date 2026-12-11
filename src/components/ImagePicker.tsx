import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { api } from '../api/client'
import type { UploadedFile } from '../api/types'
import { ErrorBox, Picture, useAction } from './ui'

export type Image = { image_id: number | null; image: string | null }

export function ImagePicker({ value, onChange }: { value: Image; onChange: (image: Image) => void }) {
  const { t } = useTranslation()
  const { busy, error, run } = useAction()
  const id = useId()

  async function upload(file: File) {
    const form = new FormData()
    form.append('file', file)
    form.append('folder', 'images')
    const saved = await api<UploadedFile>('POST', '/file/upload', form)
    onChange({ image_id: saved.id, image: saved.path })
  }

  return (
    <div>
      <Picture src={value.image} />
      {value.image_id !== null ? (
        <button
          type="button"
          className="link"
          onClick={() => onChange({ image_id: null, image: null })}
        >
          {t('question.removeImage')}
        </button>
      ) : (
        <label htmlFor={id} className="link">
          {busy ? t('question.uploading') : t('question.addImage')}
          <input
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            disabled={busy}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = '' // the same file may be chosen again
              if (file) void run(() => upload(file))
            }}
          />
        </label>
      )}
      {error != null && <ErrorBox error={error} />}
    </div>
  )
}
