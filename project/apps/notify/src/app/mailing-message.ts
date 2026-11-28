export function formatMailing(
  posts: { postId: string; title: string; publishedAt: Date }[],
  publicUrl: string,
) {
  const base = publicUrl.replace(/\/$/, '');
  const escape = (value: string) =>
    value.replace(
      /[&<>"']/g,
      (character) =>
        ({
          '&': '&amp;',
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#39;',
        })[character] ?? character,
    );
  const items = posts.map((post) => ({
    title: post.title,
    url: `${base}/${encodeURIComponent(post.postId)}`,
    date: post.publishedAt.toISOString().slice(0, 10),
  }));
  return {
    text:
      'Новые публикации Readme\n\n' +
      items
        .map(
          (post, index) =>
            `${index + 1}. ${post.title} (${post.date})\n${post.url}`,
        )
        .join('\n\n'),
    html:
      '<h1>Новые публикации Readme</h1><ol>' +
      items
        .map(
          (post) =>
            `<li><a href="${escape(post.url)}">${escape(post.title)}</a> <small>${post.date}</small></li>`,
        )
        .join('') +
      '</ol>',
  };
}
