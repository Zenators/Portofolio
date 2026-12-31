Bun.serve({
  port: 3000,
  routes: {
    "/*" : { dir : "."},
  },
});