// Centralized feature flags module
// Grok Code Fast 1: Accelerated heuristic-based structured data detection

const activeFlags = {
  grok_code_fast_1: true, // Enabled for all clients
};

function isEnabled(flag) {
  return !!activeFlags[flag];
}

function listFlags() {
  return Object.keys(activeFlags).map(key => ({ name: key, enabled: !!activeFlags[key] }));
}

module.exports = { isEnabled, listFlags };
