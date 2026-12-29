let pond;
let state;

self.onmessage = async ({ data }) => {
  switch (data.type) {
    case 'start':
      try {
        state = data.state;
        const context = data.canvas.getContext('webgl2', {
          alpha: false, antialias: false, failIfMajorPerformanceCaveat: true,
        });
        if (!context) {
          self.postMessage({ type: 'fallback' });
          return;
        }
        const { startPond } = await import('./main.js');
        pond = await startPond(data.canvas, context, message => self.postMessage(message));
        pond.setState(state);
      } catch (error) {
        self.postMessage({ type: 'fallback', message: error.message });
      }
      break;
    case 'state':
      state = data.state;
      pond?.setState(state);
      break;
    case 'disturb':
      pond?.disturb(data.event);
      break;
    case 'endStroke':
      pond?.endStroke();
      break;
  }
};
