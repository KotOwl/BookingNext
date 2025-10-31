// Script to fix Prisma Client default.js for Next.js compatibility
const fs = require("fs");
const path = require("path");

const prismaClientDir = path.join(__dirname, "../node_modules/.prisma/client");
const defaultJsPath = path.join(prismaClientDir, "default.js");
const clientTsPath = path.join(prismaClientDir, "client.ts");
const clientJsPath = path.join(prismaClientDir, "client.js");

// Check if client.ts exists
if (!fs.existsSync(clientTsPath)) {
  console.error("❌ Prisma Client not generated. Run: npm run db:generate");
  process.exit(1);
}

// Create a JavaScript wrapper that properly constructs PrismaClient
// IMPORTANT: Do NOT require any .ts files - only use JavaScript modules
// We'll use getPrismaClient from runtime with the config from internal/class.ts
// But since internal/class.ts is TypeScript, we need to construct the config manually
const clientJsContent = `// JavaScript wrapper for Prisma Client
// This file constructs PrismaClient using only JavaScript modules
// Replicates the logic from internal/class.ts but in pure JavaScript

const path = require('path');
const { getPrismaClient } = require('@prisma/client/runtime/library');

// Get the directory of this file (where Prisma Client is generated)
// In CommonJS modules, __dirname is available automatically
// We'll use a function to get it when the file is loaded
const getDirname = () => {
  // In CommonJS, __dirname is available in the module scope
  // This will be replaced at runtime
  if (typeof __dirname !== 'undefined') {
    return __dirname;
  }
  // Fallback: construct from require.resolve
  const fs = require('fs');
  const currentFile = __filename || module.filename || process.argv[1];
  return path.dirname(currentFile);
};

// Read the config from internal/class.ts by reading the file directly
// Since internal/class.ts is TypeScript, we need to construct config manually
// Using the full config structure from Prisma's internal/class.ts
const enginesVersion = require('@prisma/engines-version').enginesVersion;

// Construct the config object that getPrismaClient needs
// This replicates the exact structure from internal/class.ts
const config = {
  generator: {
    name: 'client',
    provider: { value: 'prisma-client', fromEnvVar: null },
    output: { value: getDirname(), fromEnvVar: null },
    config: { engineType: 'library' },
    binaryTargets: [{ value: 'darwin-arm64', fromEnvVar: null, native: true }],
    previewFeatures: [],
    sourceFilePath: path.resolve(getDirname(), '../../../prisma/schema.prisma'),
    isCustomOutput: true
  },
  relativePath: '../../../prisma',
  clientVersion: '6.18.0',
  engineVersion: enginesVersion,
  datasourceNames: ['db'],
  activeProvider: 'postgresql',
  postinstall: false,
  inlineDatasources: {
    db: {
      url: { fromEnvVar: 'DATABASE_URL', value: null }
    }
  },
  inlineSchema: require('fs').readFileSync(path.resolve(getDirname(), '../../../prisma/schema.prisma'), 'utf-8'),
  inlineSchemaHash: require('crypto').createHash('sha256').update(require('fs').readFileSync(path.resolve(getDirname(), '../../../prisma/schema.prisma'), 'utf-8')).digest('hex'),
  copyEngine: true,
  runtimeDataModel: (() => {
    // Read runtimeDataModel from internal/class.ts
    const fs = require('fs');
    const classTsPath = path.join(getDirname(), 'internal/class.ts');
    try {
      if (fs.existsSync(classTsPath)) {
        const classTsContent = fs.readFileSync(classTsPath, 'utf-8');
        // Find the line with config.runtimeDataModel = JSON.parse("...")
        // Extract the JSON string from the JSON.parse call
        const parseMatch = classTsContent.match(/config\.runtimeDataModel = JSON\.parse\("([^"]*(?:\\.[^"]*)*)"\)/);
        if (parseMatch) {
          // Unescape the JSON string - use String.raw or proper escaping
          const escapedJson = parseMatch[1];
          // Replace escaped sequences properly
          const unescapedJson = escapedJson
            .replace(/\\"/g, '"')
            .replace(/\\n/g, String.fromCharCode(10))
            .replace(/\\\\/g, String.fromCharCode(92));
          return JSON.parse(unescapedJson);
        }
      }
    } catch (e) {
      console.warn('Failed to read runtimeDataModel from internal/class.ts:', e.message);
    }
    return { models: {}, enums: {}, types: {} };
  })(),
  dirname: getDirname()
};

// Get PrismaClient class
// Following the same pattern as internal/class.ts: set config.dirname and call getPrismaClient
let PrismaClient = null;

try {
  // Set dirname in config (this is done in internal/class.ts before calling getPrismaClient)
  const dirname = getDirname();
  config.dirname = dirname;
  
  // Call getPrismaClient - this should return the PrismaClient constructor class
  PrismaClient = getPrismaClient(config);
  
  // Verify that PrismaClient works by checking if it's a constructor
  if (typeof PrismaClient !== 'function') {
    throw new Error('getPrismaClient did not return a constructor function');
  }
} catch (e) {
  throw new Error('Failed to construct PrismaClient: ' + e.message);
}

// Export PrismaClient
module.exports = { PrismaClient };
module.exports.PrismaClient = PrismaClient;
module.exports.default = { PrismaClient };
`;

// Create default.js that properly exports PrismaClient
// Since @prisma/client/index.js requires this file, we need to export properly
// Use client.js wrapper which should construct PrismaClient without TypeScript
const defaultJsContent = `// Prisma Client default entry point for Next.js
// Export from client.js wrapper which constructs PrismaClient without TypeScript files
module.exports = require('./client.js');
module.exports.default = require('./client.js');
`;

try {
  // Create client.js wrapper
  fs.writeFileSync(clientJsPath, clientJsContent);
  console.log("✅ Created client.js wrapper");

  // Create/update default.js
  fs.writeFileSync(defaultJsPath, defaultJsContent);
  console.log("✅ Created default.js for Prisma Client");
} catch (error) {
  console.error("❌ Error creating Prisma Client files:", error.message);
  process.exit(1);
}
