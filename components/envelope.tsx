import { cn } from '@/lib/utils'

// A cream envelope with a banig liner and a wax seal. Toggle `open` to play the reveal:
//   0 ms     the seal cracks in two (with a gold ring)
//   250 ms   the flap swings open, its shadow lifts
//   750 ms   the envelope dips a little while the card is pulled up and out
//   1550 ms  the card comes in front and settles, slightly tilted; gold stars drift up
// Closing plays it back in reverse. Sized in cqw (1cqw = 1% of the envelope's width), so it
// scales with whatever width its parent gives it. Only transform and opacity animate, and
// reduced motion skips straight to the end state.
//
// Leave headroom above it: at the peak the card rises about 85% of the envelope's height.

const EASE = 'cubic-bezier(0.6, 0, 0.2, 1)'
const SETTLE = 'cubic-bezier(0.2, 0.8, 0.2, 1)'
const STILL = 'motion-reduce:transition-none!'

const triangle = '[clip-path:polygon(0_0,100%_0,50%_100%)]'
const triangleUp = '[clip-path:polygon(0_100%,100%_100%,50%_0)]'
const star = '[clip-path:polygon(50%_0,61%_39%,100%_50%,61%_61%,50%_100%,39%_61%,0_50%,39%_39%)]'

const sparkles = [
  { x: 28, dx: -10, dy: -34, size: 3.4, delay: 950 },
  { x: 40, dx: -4, dy: -48, size: 2.4, delay: 1080 },
  { x: 49, dx: 2, dy: -40, size: 4, delay: 900 },
  { x: 58, dx: 7, dy: -52, size: 2.2, delay: 1180 },
  { x: 70, dx: 12, dy: -32, size: 3, delay: 1000 },
  { x: 34, dx: -15, dy: -22, size: 2, delay: 1300 },
  { x: 64, dx: 16, dy: -20, size: 2.6, delay: 1350 },
]

function SealFace({ initial }: { initial: string }) {
  return (
    <span className="absolute inset-0 flex items-center justify-center rounded-full bg-[radial-gradient(circle_at_35%_30%,oklch(0.62_0.16_32),var(--primary)_55%,oklch(0.43_0.14_30))] shadow-[0_0.6cqw_1.2cqw_oklch(0.23_0.028_20/0.35)]">
      <span className="absolute inset-[13%] rounded-full border border-primary-foreground/30" />
      <span
        className="font-serif text-[length:7cqw] italic leading-none text-primary-foreground/90"
        style={{ fontVariationSettings: '"SOFT" 100, "WONK" 1' }}
      >
        {initial}
      </span>
    </span>
  )
}

type EnvelopeProps = {
  open: boolean
  /** Monogram pressed into the wax seal. */
  initial?: string
  /** Pulse a soft ring on the seal while closed, to invite a tap. */
  hint?: boolean
  /** The card's face. Size its text in cqw so it scales with the envelope. */
  children?: React.ReactNode
  className?: string
  onClick?: () => void
}

export function Envelope({ open, initial = 's', hint = false, children, className, onClick }: EnvelopeProps) {
  return (
    <div
      onClick={onClick}
      className={cn('@container relative aspect-[3/2] w-full [perspective:900px]', onClick && 'cursor-pointer', STILL, className)}
      style={{
        transform: open ? 'translateY(8%)' : 'translateY(0)',
        transition: open ? 'transform 900ms ease-in-out 750ms' : 'transform 700ms ease-in-out 500ms',
      }}
    >
      {/* back of the envelope, with the banig liner showing inside */}
      <div className="absolute inset-0 rounded-[2cqw] bg-[oklch(0.86_0.035_75)] shadow-[0_6cqw_10cqw_-6cqw_oklch(0.23_0.028_20/0.5)]" />
      <div className={cn('banig absolute inset-x-[4%] top-[3%] h-[47%]', triangle)}>
        <span className="absolute inset-0 bg-[linear-gradient(180deg,oklch(0.23_0.028_20/0.35),transparent_75%)]" />
      </div>

      {/* the card: the outer layer rises out of the pocket, the inner layer settles in front */}
      <div
        className={cn('absolute inset-x-[6%] bottom-[5%] top-[5%]', STILL)}
        style={{
          transform: open ? 'translateY(-100%)' : 'translateY(0)',
          zIndex: open ? 40 : 10,
          transition: open
            ? `transform 700ms ${EASE} 850ms, z-index 1ms linear 1550ms`
            : `transform 550ms ${EASE} 500ms, z-index 1ms linear 450ms`,
        }}
      >
        <div
          className={cn('relative size-full', STILL)}
          style={{
            transform: open ? 'translateY(52%) scale(1.04) rotate(-1.5deg)' : 'translateY(0)',
            transition: open ? `transform 850ms ${SETTLE} 1600ms` : `transform 450ms ${EASE}`,
          }}
        >
          <span
            className={cn(
              'absolute inset-0 rounded-[1.2cqw] shadow-[0_3cqw_6cqw_-2cqw_oklch(0.23_0.028_20/0.45)]',
              STILL,
            )}
            style={{
              opacity: open ? 1 : 0,
              transition: open ? 'opacity 600ms ease 1600ms' : 'opacity 300ms ease',
            }}
          />
          <div className="relative flex size-full flex-col items-center justify-center overflow-hidden rounded-[1.2cqw] bg-card px-[6%] text-center text-ink">
            <span className="pointer-events-none absolute inset-[3.5%] rounded-[0.6cqw] border border-foil/60" />
            {children}
          </div>
        </div>
      </div>

      {/* front pocket with its fold lines */}
      <div className="absolute inset-0 z-20 overflow-hidden rounded-[2cqw] [clip-path:polygon(0_0,50%_52%,100%_0,100%_100%,0_100%)]">
        <div className="absolute inset-0 bg-[linear-gradient(180deg,oklch(0.9_0.03_78),oklch(0.875_0.034_75))]" />
        <span className="absolute inset-0 bg-[linear-gradient(155deg,transparent_49.6%,oklch(0.8_0.04_70)_50%,transparent_50.4%),linear-gradient(-155deg,transparent_49.6%,oklch(0.8_0.04_70)_50%,transparent_50.4%)]" />
      </div>

      {/* soft shadow the closed flap casts on the pocket */}
      <div
        className={cn('absolute inset-x-[1%] top-0 z-[25] h-[60%] blur-[1.2cqw]', STILL)}
        style={{
          opacity: open ? 0 : 1,
          transition: open ? 'opacity 250ms ease 150ms' : 'opacity 400ms ease 1600ms',
        }}
      >
        <div className={cn('size-full bg-ink/20', triangle)} />
      </div>

      {/* the flap: cream outside, banig inside */}
      <div
        className={cn('absolute inset-x-0 top-0 h-[56%] origin-top [transform-style:preserve-3d]', STILL)}
        style={{
          transform: open ? 'rotateX(180deg)' : 'rotateX(0deg)',
          zIndex: open ? 0 : 30,
          transition: open
            ? `transform 800ms ${EASE} 250ms, z-index 1ms linear 650ms`
            : `transform 650ms ${EASE} 1000ms, z-index 1ms linear 1330ms`,
        }}
      >
        <div
          className={cn(
            'absolute inset-0 bg-[linear-gradient(180deg,oklch(0.93_0.025_80),oklch(0.895_0.032_76))] [backface-visibility:hidden]',
            triangle,
          )}
        />
        {/* The inside face. It is turned 180° here and again with the flap, so the two flips cancel
            and its clip is drawn as it should look once open: liner pointing UP, base on the hinge. */}
        <div className={cn('banig absolute inset-0 [backface-visibility:hidden] [transform:rotateX(180deg)]', triangleUp)}>
          <span className="absolute inset-0 bg-[linear-gradient(0deg,oklch(0.23_0.028_20/0.3),transparent_70%)]" />
          <span className="absolute inset-x-0 bottom-0 h-[1.5%] bg-foil/70" />
        </div>
      </div>

      {/* wax seal: two halves that crack apart */}
      <span className="absolute left-1/2 top-[56%] z-50 size-[15cqw] -translate-x-1/2 -translate-y-1/2">
        {hint && !open && (
          <span className="absolute -inset-[1cqw] rounded-full ring-2 ring-primary/40 motion-safe:animate-ping" />
        )}
        {open && <span className="animate-burst absolute -inset-[1.5cqw] rounded-full border-[0.6cqw] border-foil" />}
        <span
          className={cn(
            'absolute inset-0 [clip-path:polygon(0_0,54%_0,47%_30%,56%_55%,46%_78%,52%_100%,0_100%)]',
            STILL,
          )}
          style={{
            transform: open ? 'translate(-30%, 14%) rotate(-20deg)' : 'none',
            opacity: open ? 0 : 1,
            transition: open
              ? 'transform 500ms ease-out, opacity 400ms ease 100ms'
              : 'transform 1ms linear 1600ms, opacity 350ms ease 1650ms',
          }}
        >
          <SealFace initial={initial} />
        </span>
        <span
          className={cn(
            'absolute inset-0 [clip-path:polygon(54%_0,100%_0,100%_100%,52%_100%,46%_78%,56%_55%,47%_30%)]',
            STILL,
          )}
          style={{
            transform: open ? 'translate(30%, 16%) rotate(18deg)' : 'none',
            opacity: open ? 0 : 1,
            transition: open
              ? 'transform 500ms ease-out, opacity 400ms ease 100ms'
              : 'transform 1ms linear 1600ms, opacity 350ms ease 1650ms',
          }}
        >
          <SealFace initial={initial} />
        </span>
      </span>

      {/* gold stars drifting out of the envelope */}
      {open &&
        sparkles.map((s, i) => (
          <span
            key={i}
            className={cn('animate-drift pointer-events-none absolute top-[18%] z-50 bg-foil', star)}
            style={
              {
                left: `${s.x}%`,
                width: `${s.size}cqw`,
                height: `${s.size}cqw`,
                animationDelay: `${s.delay}ms`,
                '--dx': `${s.dx}cqw`,
                '--dy': `${s.dy}cqw`,
              } as React.CSSProperties
            }
          />
        ))}
    </div>
  )
}
