import { ImageResponse } from 'next/og';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const days = searchParams.get('days') ?? '0';
  const streak = searchParams.get('streak') ?? '0';
  const done = searchParams.get('done') ?? '0';
  const title = (searchParams.get('title') ?? 'Geri sayım')
    .slice(0, 40)
    .toLocaleUpperCase('tr-TR');

  const font = await fetch(
    new URL('./ArchivoBlack-Regular.ttf', import.meta.url)
  ).then((res) => res.arrayBuffer());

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
        <div style={{ fontSize: 64, color: '#fb923c', marginTop: 90, display: 'flex' }}>
          {`🔥 ${streak} gün seri  |  bugün ${done}/3`}
        </div>
        <div style={{ fontSize: 44, color: '#737373', marginTop: 160, display: 'flex' }}>
          @hamzafatihk
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      emoji: 'twemoji',
      fonts: [{ name: 'Archivo Black', data: font, style: 'normal', weight: 400 }],
    }
  );
}