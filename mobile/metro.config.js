// O app reaproveita a lógica da web (../src/lib e ../src/contexts).
// Duas peças mudam de plataforma e são trocadas aqui: o cliente do Supabase e o "plataforma.ts".
const path = require('path')
const { getDefaultConfig } = require('expo/metro-config')

const projeto = __dirname
const compartilhado = path.resolve(projeto, '../src')

const config = getDefaultConfig(projeto)

config.watchFolders = [compartilhado]
// Tudo que o código compartilhado importa de pacotes vem do node_modules DESTA pasta
// (evita duas cópias do React).
config.resolver.nodeModulesPaths = [path.resolve(projeto, 'node_modules')]
config.resolver.disableHierarchicalLookup = true

const trocas = {
  supabase: path.resolve(projeto, 'src/plataforma/supabase.ts'),
  plataforma: path.resolve(projeto, 'src/plataforma/plataforma.ts'),
}

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (context.originModulePath.startsWith(compartilhado) && moduleName.startsWith('.')) {
    const m = moduleName.match(/\/(supabase|plataforma)(?:\.ts)?$/) || moduleName.match(/^\.\/(supabase|plataforma)(?:\.ts)?$/)
    if (m) return { type: 'sourceFile', filePath: trocas[m[1]] }
  }
  return context.resolveRequest(context, moduleName, platform)
}

module.exports = config
