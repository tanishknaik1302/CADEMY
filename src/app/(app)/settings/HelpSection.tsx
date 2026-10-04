'use client';

import { useTour } from '@/components/tour/Tour';
import { Button, Panel } from '@/components/ui';

/** Start the workspace tutorial or the tour of the app's pages again. */
export function HelpSection() {
  const tour = useTour();
  return (
    <Panel title="Tutorials">
      <div className="stack" style={{ gap: 12 }}>
        <ul className="muted" style={{ fontSize: 14, margin: 0, paddingLeft: 18 }}>
          <li>Tutorial: the 3D workspace, and the basics of CAD and Onshape.</li>
          <li>Moving around the site: where everything is in the menu, on Home and in a project.</li>
        </ul>
        <div className="row" style={{ gap: 10, flexWrap: 'wrap' }}>
          <Button variant="primary" onClick={tour.requestTutorial}>
            Start the tutorial
          </Button>
          <Button onClick={tour.start}>Moving around the site</Button>
        </div>
      </div>
    </Panel>
  );
}
