import type { NextConfig } from "next";

fetch('http://127.0.0.1:7244/ingest/46371865-81ae-4abc-98fb-4221e972cc71',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'next.config.ts:3',message:'nextConfig sendo carregado (pós-fix)',data:{hasWebpack:false,hasTurbopack:false},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'A'})}).catch(()=>{});

const nextConfig: NextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
};

fetch('http://127.0.0.1:7244/ingest/46371865-81ae-4abc-98fb-4221e972cc71',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({location:'next.config.ts:10',message:'nextConfig exportado (pós-fix)',data:{configKeys:Object.keys(nextConfig)},timestamp:Date.now(),sessionId:'debug-session',runId:'post-fix',hypothesisId:'A'})}).catch(()=>{});

export default nextConfig;
