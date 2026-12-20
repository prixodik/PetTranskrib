// Каркас: обработчик реализуется в группе 6 плана (tasks.md).
export default {
  async fetch(): Promise<Response> {
    return Response.json(
      { error: { code: 'not_implemented', message: 'Обработка ещё не реализована.' } },
      { status: 501 },
    );
  },
};
