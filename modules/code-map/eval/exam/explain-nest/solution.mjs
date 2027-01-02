export const solve = () => JSON.stringify({ files: ['router/router-execution-context.ts', 'guards/guards-consumer.ts', 'interceptors/interceptors-consumer.ts',
  'pipes/pipes-consumer.ts', 'router/router-proxy.ts', 'exceptions/exceptions-handler.ts'].map(f => 'packages/core/' + f) })
