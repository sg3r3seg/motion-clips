import React from 'react';
import { registerRoot, Composition } from 'remotion';
import { HebrewTitle } from './HebrewTitle.jsx';

registerRoot(() => (
  <Composition id="HebrewTitle" component={HebrewTitle} durationInFrames={90} fps={30} width={1080} height={1920}
    defaultProps={{ text: 'שלום מ-Remotion', sub: 'Hebrew + English' }} />
));
