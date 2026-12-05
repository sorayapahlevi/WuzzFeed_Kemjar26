const appPromise = import('../backend/index.js').then((mod) => mod.default)

module.exports = async function handler(req, res) {
  const app = await appPromise
  return app(req, res)
}
