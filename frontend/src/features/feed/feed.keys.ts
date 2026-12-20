
export const feedKeys = {

  all: ['feed'] as const,

  user: (userId: number) =>
    [...feedKeys.all, userId] as const,

  lists: (userId: number) =>
    [...feedKeys.user(userId), 'lists'] as const,

  home: (userId: number) =>
    [...feedKeys.lists(userId), 'home'] as const,

  mine: (userId: number) =>
    [...feedKeys.lists(userId), 'mine'] as const,

  saved: (userId: number) =>
    [...feedKeys.lists(userId), 'saved'] as const,

  detail: (userId: number, postId: number) =>
    [
      ...feedKeys.user(userId),
      'detail',
      postId,
    ] as const,

  comments: (userId: number, postId: number) =>
    [
      ...feedKeys.user(userId),
      'comments',
      postId,
    ] as const,

};
