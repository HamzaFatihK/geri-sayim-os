import { ImageResponse } from 'next/og';

export async function GET(req: Request) {
  const { searchParams, origin } = new URL(req.url);
  const days = searchParams.get('days') ?? '0';
  const streak = searchParams.get('streak') ?? '0';
  const done = searchParams.get('done') ?? '0';
  const title = (searchParams.get('title') ?? 'Geri sayım')
    .slice(0, 40)
    .toLocaleUpperCase('tr-TR');

  let font: ArrayBuffer | null = null;
  try {
    const res = await fetch(`${origin}/ArchivoBlack-Regular.ttf`);
    if (!res.ok) throw new Error(`font status ${res.status}`);
    font = await res.arrayBuffer();
  } catch (e) {
    console.error('Font yüklenemedi', e);
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0a0a0a',
          color: 'white',
          fontFamily: 'Archivo Black',
          padding: '0 80px',
        }}
      >
        <div
          style={{
            fontSize: 56,
            color: '#a3a3a3',
            display: 'flex',
            textAlign: 'center',
            justifyContent: 'center',
          }}
        >
          {title}
        </div>
        <div style={{ fontSize: 420, lineHeight: 1, display: 'flex', marginTop: 20 }}>
          {days}
        </div>
        <div style={{ fontSize: 72, color: '#a3a3a3', display: 'flex' }}>GÜN KALDI</div>
        <div style={{ display: 'flex', alignItems: 'center', marginTop: 90 }}>
          <div style={{ fontSize: 110, display: 'flex' }}>🔥</div>
          <div style={{ fontSize: 64, color: '#fb923c', display: 'flex', marginLeft: 24 }}>
            {`${streak} gün seri  |  bugün ${done}/3`}
          </div>
        </div>
        <div
  style={{
    fontSize: 44,
    color: '#737373',
    marginTop: 160,
    display: 'flex',
    flexDirection: 'column',
    gap: 12, // Satırlar arası boşluk (istersen değiştirebilir veya silebilirsin)
  }}
>
  <span>youtube @hamzafatihk</span>
  <span>tiktok @hamzafatihk</span>
  <span>instagram @hamzafatih_k</span>
</div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      emoji: 'twemoji',
      fonts: font
        ? [{ name: 'Archivo Black', data: font, style: 'normal', weight: 400 }]
        : undefined,
    }
  );
}