interface ImageSource {
  url?: string
  alt?: string
}

interface Builder {
  url: () => string
  width: (w: number) => Builder
  height: (h: number) => Builder
  fit: (mode: string) => Builder
}

export function urlFor(source: ImageSource | null | undefined): Builder {
  const rawUrl = source?.url ?? ''
  const builder: Builder = {
    url: () => rawUrl,
    width: (_: number) => builder,
    height: (_: number) => builder,
    fit: (_: string) => builder,
  }
  return builder
}
