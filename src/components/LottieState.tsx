import { Lottie } from 'lottie-react';

// Lightweight offline Lottie JSON definitions (cool metallic silver / white / ice-blue)
const SUCCESS_LOTTIE = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 60,
  w: 120,
  h: 120,
  nm: 'Success',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'Check',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 10, s: [60, 60, 100], e: [108, 108, 100] },
            { t: 26, s: [108, 108, 100], e: [100, 100, 100] },
            { t: 38, s: [100, 100, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            {
              ty: 'sh',
              ks: {
                a: 0,
                k: {
                  i: [[0, 0], [0, 0], [0, 0]],
                  o: [[0, 0], [0, 0], [0, 0]],
                  v: [[-22, 2], [-6, 18], [24, -15]],
                  c: false,
                },
              },
            },
            {
              ty: 'tm',
              s: { a: 0, k: 0 },
              e: {
                a: 1,
                k: [
                  { t: 12, s: [0], e: [100] },
                  { t: 36, s: [100] },
                ],
              },
              o: { a: 0, k: 0 },
            },
            {
              ty: 'st',
              c: { a: 0, k: [0.92, 0.96, 1.0, 1] },
              o: { a: 0, k: 100 },
              w: { a: 0, k: 8 },
              lc: 2,
              lj: 2,
            },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'Ring',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: -90 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [92, 92] } },
            {
              ty: 'tm',
              s: { a: 0, k: 0 },
              e: {
                a: 1,
                k: [
                  { t: 0, s: [0], e: [100] },
                  { t: 28, s: [100] },
                ],
              },
              o: { a: 0, k: 0 },
            },
            {
              ty: 'st',
              c: { a: 0, k: [0.22, 0.74, 0.97, 1] },
              o: { a: 0, k: 100 },
              w: { a: 0, k: 5 },
              lc: 2,
            },
            { ty: 'fl', c: { a: 0, k: [0.10, 0.12, 0.15, 0.92] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 60,
      st: 0,
    },
  ],
};

const LOADING_LOTTIE = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 90,
  w: 120,
  h: 120,
  nm: 'Loading',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'IceArc',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: {
          a: 1,
          k: [
            { t: 0, s: [0], e: [360] },
            { t: 90, s: [360] },
          ],
        },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [80, 80] } },
            { ty: 'tm', s: { a: 0, k: 0 }, e: { a: 0, k: 34 }, o: { a: 0, k: 0 } },
            { ty: 'st', c: { a: 0, k: [0.89, 0.93, 0.98, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 7 }, lc: 2 },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 90,
      st: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'Track',
      sr: 1,
      ks: {
        o: { a: 0, k: 28 },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 60, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [80, 80] } },
            { ty: 'st', c: { a: 0, k: [0.58, 0.64, 0.72, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 7 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 90,
      st: 0,
    },
  ],
};

const EMPTY_LOTTIE = {
  v: '5.7.4',
  fr: 60,
  ip: 0,
  op: 120,
  w: 120,
  h: 120,
  nm: 'Empty',
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'Box',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 0, k: 0 },
        p: {
          a: 1,
          k: [
            { t: 0, s: [60, 62, 0], e: [60, 52, 0] },
            { t: 60, s: [60, 52, 0], e: [60, 62, 0] },
            { t: 120, s: [60, 62, 0] },
          ],
        },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'rc', d: 1, s: { a: 0, k: [52, 42] }, p: { a: 0, k: [0, 6] }, r: { a: 0, k: 8 } },
            { ty: 'st', c: { a: 0, k: [0.88, 0.92, 0.96, 0.92] }, o: { a: 0, k: 100 }, w: { a: 0, k: 4.5 } },
            { ty: 'fl', c: { a: 0, k: [0.88, 0.92, 0.96, 0.14] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
        {
          ty: 'gr',
          it: [
            { ty: 'rc', d: 1, s: { a: 0, k: [62, 12] }, p: { a: 0, k: [0, -18] }, r: { a: 0, k: 5 } },
            { ty: 'st', c: { a: 0, k: [0.88, 0.92, 0.96, 0.92] }, o: { a: 0, k: 100 }, w: { a: 0, k: 4 } },
            { ty: 'fl', c: { a: 0, k: [0.58, 0.64, 0.72, 0.28] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 120,
      st: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'Halo',
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [14], e: [30] },
            { t: 60, s: [30], e: [14] },
            { t: 120, s: [14] },
          ],
        },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [60, 62, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [94, 94] } },
            { ty: 'fl', c: { a: 0, k: [0.75, 0.84, 0.94, 1] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 120,
      st: 0,
    },
  ],
};

interface LottieStateProps {
  kind: 'success' | 'loading' | 'empty';
  size?: number;
  className?: string;
}

export function LottieState({ kind, size = 84, className = '' }: LottieStateProps) {
  const animationData =
    kind === 'success' ? SUCCESS_LOTTIE : kind === 'loading' ? LOADING_LOTTIE : EMPTY_LOTTIE;

  return (
    <div
      style={{ width: size, height: size }}
      className={`mx-auto flex items-center justify-center ${className}`}
      aria-hidden="true"
    >
      <Lottie
        src={animationData}
        loop={kind !== 'success'}
        autoplay
        style={{ width: size, height: size }}
      />
    </div>
  );
}
