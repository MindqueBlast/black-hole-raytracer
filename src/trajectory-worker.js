import { exploreRay } from './physics/trajectory.js';

self.onmessage = ({data: {id, b, budget}}) => {
  try {
    self.postMessage({id, result: exploreRay(b, budget)});
  } catch (error) {
    self.postMessage({id, error: error.message});
  }
};
