import { Popover } from 'radix-ui';
import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useUIStore } from '@/app/ui-store';
import { Button } from '@/components/ui';

/** Where Feedback is on this screen: its sidebar row, or the phone's More tab. */
const findTarget = () =>
  [
    ...document.querySelectorAll<HTMLElement>(
      '[aria-label="Main navigation"] :is(a[href="/feedback"], a[href="/more"])',
    ),
  ].find((el) => el.offsetWidth > 0);

/** Shown once per device, the first time the app opens on Today: this is a test version, say what you think. */
export function FeedbackTour() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const seen = useUIStore((s) => s.feedbackTourSeen);
  const close = () => useUIStore.setState({ feedbackTourSeen: true });
  const [target, setTarget] = useState<{ el: HTMLElement; rect: DOMRect }>();
  const due = !seen && pathname === '/';

  useEffect(() => {
    if (!due) return;
    const measure = () => {
      const el = findTarget();
      setTarget(el && { el, rect: el.getBoundingClientRect() });
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [due]);

  if (!due || !target) return null;
  const { el, rect } = target;
  const phone = el.getAttribute('href') === '/more';
  return (
    <Popover.Root open modal onOpenChange={(o) => !o && close()}>
      <Popover.Anchor virtualRef={{ current: el }} />
      <Popover.Portal>
        <div>
          {/* The page dims, except for the menu item itself. */}
          <div
            aria-hidden
            className="pointer-events-none fixed z-50 rounded-md shadow-[0_0_0_200vmax_var(--scrim)]"
            style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
          />
          <Popover.Content
            side={phone ? 'top' : 'right'}
            align="end"
            sideOffset={10}
            collisionPadding={12}
            aria-labelledby="tour-title"
            // A stray tap outside must not lose the one time this shows.
            onInteractOutside={(e) => e.preventDefault()}
            className="anim-pop border-line bg-surface-3 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-2xl border p-5 shadow-2xl focus:outline-none"
          >
            <h2 id="tour-title" className="title-block">
              You’re trying a test version
            </h2>
            <p className="mt-2 text-sm">Your feedback decides what changes next. Tell me about:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              <li>a feature you miss, or want more of</li>
              <li>anything confusing, or that doesn’t look right</li>
              <li>something that doesn’t work</li>
              <li>anything else on your mind</li>
            </ul>
            <p className="text-muted mt-3 text-sm">
              {phone ? 'Open More, then Feedback.' : 'It’s always here in the menu.'} Write it down and press
              Send.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button
                onClick={() => {
                  close();
                  void navigate('/feedback');
                }}
              >
                Open Feedback
              </Button>
              <Button variant="primary" onClick={close}>
                Got it
              </Button>
            </div>
            <Popover.Arrow width={16} height={8} className="fill-[var(--surface-3)]" />
          </Popover.Content>
        </div>
      </Popover.Portal>
    </Popover.Root>
  );
}
