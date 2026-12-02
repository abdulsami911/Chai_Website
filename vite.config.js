import { Readable } from 'node:stream';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [{
    name: 'local-shop',
    configureServer(server) {
      server.middlewares.use(async (req,res,next) => {
        if (req.url?.split('?')[0] !== '/api/shop') return next();
        try {
          const {default: handler} = await import('./api/shop.js');
          const request = new Request(new URL(req.url,`http://${req.headers.host}`), {
            method:req.method,headers:req.headers,
            ...(req.method === 'POST' ? {body:Readable.toWeb(req),duplex:'half'} : {}),
          });
          const response = await handler.fetch(request);
          res.writeHead(response.status,Object.fromEntries(response.headers));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          next(error);
        }
      });
    },
  }],
});
