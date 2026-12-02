/**
 * Development/test shim allowing `src/client/*.js` modules to be syntax-checked
 * and directly imported in Node unit tests (`node --test`).
 *
 * `scripts/build-client.mjs` strips imports from `./react-shim.js` because the
 * assembled `client.js` binds `const React = require('react')` and
 * `const h = React.createElement` inside the DSH ModuleLoader factory.
 */
export const React = globalThis.React ?? {
  Fragment: Symbol.for("react.fragment"),
  memo: (fn) => fn,
  createElement: () => null,
  createContext: (value) => ({ _currentValue: value, Provider: Symbol.for("react.provider") }),
  useContext: (context) => context?._currentValue ?? null,
};

export const h = (...args) => React.createElement(...args);
export const EP_CSS = '';
