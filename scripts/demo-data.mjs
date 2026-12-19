const authors = ['linhdev', 'minhsql', 'thaoops', 'khoaui', 'anbuild'];

const articles = [
  [
    'What a cold cache hides',
    'A second page load can hide a large JavaScript bundle. Open a fresh browser profile, record the network waterfall and compare the first navigation with a reload. If only the first visit hurts, inspect transfer size and parsing time separately.',
  ],
  [
    'The index that helped one query',
    'Our article list reads the newest entries first. An index on username made the author view faster, but the global list still sorted every row. Always compare the actual execution plans for both requests before paying for another index on every insert.',
  ],
  [
    'When a container is running but not ready',
    'The process can be alive while the database connection pool is still warming up. During a cold start, record the first successful query alongside the first accepted connection. That gap explains why an early request may fail even when the port is open.',
  ],
  [
    'A keyboard tour of a delete dialog',
    'Open the dialog with Enter. Press Tab until focus returns to the first control. Escape should dismiss the dialog and return focus to its trigger. After a successful deletion, move focus to the next useful control because the original trigger no longer exists.',
  ],
  [
    'Make time an input to your tests',
    'A test that sleeps for a second pays a real second on every run. Inject a clock instead. Freeze it just before midnight, store the post and assert the exact timestamp. Move it across midnight for the next case.',
  ],
  [
    'A small checklist for slow APIs',
    'Measure one request with a known payload. Split the timeline into waiting for a connection, executing SQL, mapping rows and writing the response. A fast query can still be part of a slow endpoint when the connection pool is full.',
  ],
  [
    'Two posts, one timestamp',
    'MySQL timestamps can have second precision. Insert a batch within one second and sorting by time alone leaves several valid orders. Add the primary key as a second sort key. Re-run the same query twice and compare the IDs, including the ones at the page boundary.',
  ],
  [
    'Read a trace from the outside in',
    'Start with the span that represents the full request. Follow the longest chain of dependent calls. Parallel spans overlap, so adding their durations can give a total longer than the user actually waited.',
  ],
  [
    'Why long URLs break a grid',
    'A grid item can inherit a minimum width from its content. Paste an unbroken URL into a narrow preview and inspect the computed track width. Try minmax(0, 1fr) on the track and overflow-wrap: anywhere on the text. Test again with the browser zoomed in.',
  ],
  [
    'Small fixtures make failures readable',
    'Start each test with the smallest record that demonstrates its rule. For an ownership check, two usernames and one post are enough. A full production-shaped dataset makes the crucial difference between the owner and the reader harder to see.',
  ],
  [
    'Keep the draft after an error',
    'A failed publish request should leave the editor intact. Keep the draft until the server confirms creation. If the response is lost, check the list before retrying. A timeout does not tell you whether the transaction committed.',
  ],
  [
    'Count rows before changing a join',
    'Join a post to three comments and the result contains three rows. Counting rows now counts comments. For a post count, compare COUNT(DISTINCT post.id) with a query that filters posts using EXISTS. Include a post with no comments in the fixture.',
  ],
  [
    'A practical rollback rehearsal',
    'Write one entry with the old version. Start the new version against a disposable local copy, read that entry and create another. Switch the reader back. If it cannot display both rows, the rollback plan needs work before the release.',
  ],
  [
    'Designing the empty state first',
    'An empty list can mean three things. The request is still running, it failed, or it succeeded with zero results. Give each case its own screen. Offer a first action only after a successful response.',
  ],
  [
    'Debugging a build that only fails on Monday',
    `The first build after the weekend failed before the first test ran. A retry on the same machine succeeded. We had been looking at application code for an hour before someone asked what the runner had downloaded.

## Start with a timeline

The first run spent most of its time resolving dependencies. The second run skipped that step. We saved both logs, removed private headers and lined up the timestamps around the first difference. The compiler had never started on the failing run.

## Change one variable

We gave the build an empty temporary cache while keeping the same source revision, runtime and lockfile. The failure came back. Switching to the warm cache made it disappear. That gave us a repeatable experiment without clearing anyone else’s working directory.

## Read the first error

The final message said the project could not be built. Several hundred lines earlier, a download had timed out. A scheduled cache rotation had exposed a slow mirror. The retry worked because most of the downloads were already complete.

## Keep a regression check

A warm build is useful feedback while editing. A separate cold run tells us whether a new contributor can build the same revision. We now record dependency resolution and compilation separately. When one rises, we know which log to open first.`,
  ],
];

const replies = [
  [14, 2, 'Comparing the first download in both runs helped me find a stale mirror too.'],
  [14, 0, 'I would also record the runtime version beside the lockfile.'],
  [13, 4, 'A slow response is a great way to test that the empty message never flashes.'],
  [12, 1, 'We keep a row with a null optional field for the rollback check.'],
  [11, 3, 'The post with zero comments caught a missing left join in my query.'],
  [6, 0, 'I can reproduce the tie by freezing the clock in the repository test.'],
  [3, 2, 'After deleting the last item I return focus to the list heading.'],
  [0, 4, 'The performance panel helped separate parsing from transfer time.'],
];

export async function seed(request, password) {
  const tokens = [];
  const counts = { accounts: 0, posts: 0, comments: 0 };
  for (const username of authors) {
    const credentials = { username, password };
    const email = username + '@example.test';
    if ((await request('/auth/signup', null, { ...credentials, email })) !== null)
      counts.accounts++;
    const { token } = await request('/auth/login', null, credentials);
    const user = await request('/auth/user', token);
    if (!token || user.username !== username || user.email !== email)
      throw Error('Account mismatch');
    tokens.push(token);
  }
  const existing = await request('/post/getAllPosts', tokens[0]);
  const ids = [];
  for (const [i, [title, body]] of articles.entries()) {
    const owner = i % authors.length;
    let post = existing.find((p) => p.username === authors[owner] && p.title === title);
    if (!post) {
      post = await request('/post/createPost', tokens[owner], { title, body });
      counts.posts++;
    }
    if (post.content !== body) throw Error('Existing post differs from demo');
    ids.push(post.id);
  }
  for (const [i, writer, content] of replies) {
    const postId = ids[i];
    const comments = await request('/comment/getComments/' + postId, tokens[writer]);
    if (!comments.some((c) => c.username === authors[writer] && c.content === content)) {
      await request('/comment/addComment', tokens[writer], { postId, content });
      counts.comments++;
    }
  }
  return counts;
}
