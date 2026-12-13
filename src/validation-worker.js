import { validationTests } from './physics/validation.js';
self.onmessage = ({data:{test,params}}) => {
  try {
    if (!Object.hasOwn(validationTests,test)) throw new Error('Unknown test');
    const value=validationTests[test](params,frac=>self.postMessage({type:'progress',frac}));
    self.postMessage({type:'result',value});
  } catch(error) { self.postMessage({type:'error',message:error.message}); }
};
