import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { createPost, listPosts, deletePost, deletePostGroup, getMissingContent, connectPost, changePostStatus, findSlot, getPost, updatePost, reschedulePosts, retryPosts } from './commands/posts';
import { listIntegrations, listGroups, getIntegrationSettings, triggerIntegrationTool } from './commands/integrations';
import { getAnalytics, getPostAnalytics } from './commands/analytics';
import { uploadFile, createUploadLink, listUploadLinkFiles } from './commands/upload';
import { authLogin, authLogout, authStatus, authSignup } from './commands/auth';
import { configSet, configGet } from './commands/config';
import { listWorkspaces, useWorkspace, currentWorkspace } from './commands/workspaces';
import { billingPlans, billingSubscribe, billingStatus, billingManage } from './commands/billing';
import { fotoAiStatus, fotoAiModels, fotoAiGenerate, fotoAiGet } from './commands/fotoai';
import type { Argv } from 'yargs';

yargs(hideBin(process.argv))
  .scriptName('posty')
  .usage('$0 <command> [options]')
  .option('workspace', {
    alias: 'w',
    describe:
      'Workspace id this command acts on (overrides "posty workspaces:use" and POSTY_WORKSPACE)',
    type: 'string',
    global: true,
  })
  // One place reads the choice (config.ts), so the flag becomes the env var.
  .middleware((argv: any) => {
    if (argv.workspace) {
      process.env.POSTY_WORKSPACE = String(argv.workspace);
    }
  })
  .command(
    'posts:create',
    'Create a new post (schedule, draft, or publish now)',
    (yargs: Argv) => {
      return yargs
        .option('content', {
          alias: 'c',
          describe: 'Post/comment content (repeat for a thread: first is the post, the rest are comments)',
          type: 'string',
        })
        .option('media', {
          alias: 'm',
          describe: 'Comma-separated media URLs for the corresponding -c (repeatable; URLs must come from "posty upload")',
          type: 'string',
        })
        .option('integrations', {
          alias: 'i',
          describe: 'Comma-separated list of integration IDs (from "posty integrations:list")',
          type: 'string',
        })
        .option('date', {
          alias: 's',
          describe:
            'Publish date. ALWAYS give ISO 8601 with an explicit offset ("2026-12-31T12:00:00Z" / "+01:00"), or a datetime without offset ("2026-12-31 12:00") together with a timezone (--timezone / POSTY_TIMEZONE / posty config:set timezone). A naive date with no timezone configured is an error. Required unless --type now or --json.',
          type: 'string',
        })
        .option('timezone', {
          describe:
            'IANA timezone name (e.g. Europe/Budapest) used to interpret --date when it has no explicit offset. Numeric offsets are not accepted here — put those in the date string.',
          type: 'string',
        })
        .option('type', {
          alias: 't',
          describe: 'Post type: "schedule" (default), "draft", or "now" (publish immediately)',
          type: 'string',
          choices: ['schedule', 'draft', 'now'],
          default: 'schedule',
        })
        .option('delay', {
          alias: 'd',
          describe: 'Delay in MINUTES between comments (default: 0)',
          type: 'number',
          default: 0,
        })
        .option('json', {
          alias: 'j',
          describe: 'Path to JSON file with the full post structure (see examples/)',
          type: 'string',
        })
        .option('shortLink', {
          describe: 'Use short links',
          type: 'boolean',
          default: true,
        })
        .option('settings', {
          describe: 'Platform-specific settings as JSON string (schema: "posty integrations:settings <id>")',
          type: 'string',
        })
        .option('cover-frame', {
          describe:
            'Video cover: the moment of the post\'s first video to show as the cover, in seconds (e.g. 2.5). Instagram and TikTok (TikTok: frame only, direct posts only)',
          type: 'number',
        })
        .option('cover-image', {
          describe:
            'Video cover: a separate picture for the post\'s first video (a URL from "posty upload"). Instagram only; wins over --cover-frame there',
          type: 'string',
        })
        .option('alt', {
          describe:
            'Alt text for the media of the post itself (the first -c), in -m order. Repeat once per file.',
          type: 'string',
          array: true,
        })
        .check((argv) => {
          if (!argv.json && !argv.content) {
            throw new Error('Either --content or --json is required');
          }
          if (!argv.json && !argv.integrations) {
            throw new Error('--integrations is required when not using --json');
          }
          if (!argv.json && !argv.date && argv.type !== 'now') {
            throw new Error('--date is required when not using --json (or use --type now to publish immediately)');
          }
          return true;
        })
        .example(
          '$0 posts:create -c "Hello World!" -s "2026-12-31T12:00:00Z" -i "integration-id"',
          'Simple scheduled post (explicit UTC)'
        )
        .example(
          '$0 posts:create -c "Merry Christmas! 🎄" -s "2026-12-24 18:00" --timezone Europe/Budapest -i "integration-id"',
          'Local wall-clock time with an explicit IANA timezone'
        )
        .example(
          '$0 posts:create -c "This goes out right now" -t now -i "integration-id"',
          'Publish immediately (no --date needed)'
        )
        .example(
          '$0 posts:create -c "Draft post" -s "2026-12-31T12:00:00Z" -t draft -i "integration-id"',
          'Create draft post'
        )
        .example(
          '$0 posts:create -c "Main post" -m "img1.jpg,img2.jpg" -s "2026-12-31T12:00:00Z" -i "integration-id"',
          'Post with multiple images (each URL from "posty upload")'
        )
        .example(
          '$0 posts:create -c "Main post" -m "img1.jpg" -c "First comment" -m "img2.jpg" -c "Second comment" -m "img3.jpg,img4.jpg" -s "2026-12-31T12:00:00Z" -i "integration-id"',
          'Post with comments, each having their own media'
        )
        .example(
          '$0 posts:create -c "Thread 1/3" -c "Thread 2/3" -c "Thread 3/3" -d 5 -s "2026-12-31T12:00:00Z" -i "integration-id"',
          'X (Twitter) thread with 5 minute delay between comments'
        )
        .example(
          '$0 posts:create --json ./post.json',
          'Complex post from JSON file'
        )
        .example(
          '$0 posts:create -c "Tweet content" -s "2026-12-31T12:00:00Z" --settings \'{"who_can_reply_post":"everyone"}\' -i "integration-id"',
          'X (Twitter) post with reply settings'
        )
        .example(
          '$0 posts:create -c "Video description" -s "2026-12-31T12:00:00Z" --settings \'{"title":"My Video","type":"public"}\' -i "youtube-id"',
          'YouTube post with title and visibility (saved as a draft; publish it in Posty)'
        );
    },
    createPost as any
  )
  .command(
    'posts:list',
    'List posts in a date range',
    (yargs: Argv) => {
      return yargs
        .option('startDate', {
          describe: 'Start date (ISO 8601 with explicit offset, or use --timezone). Default: 30 days ago',
          type: 'string',
        })
        .option('endDate', {
          describe: 'End date (ISO 8601 with explicit offset, or use --timezone). Default: 30 days from now',
          type: 'string',
        })
        .option('timezone', {
          describe:
            'IANA timezone name (e.g. Europe/Budapest) used to interpret --startDate/--endDate when they have no explicit offset',
          type: 'string',
        })
        .option('customer', {
          describe: 'Customer (group) ID (optional)',
          type: 'string',
        })
        .example('$0 posts:list', 'List posts (last 30 days to next 30 days)')
        .example(
          '$0 posts:list --startDate "2026-01-01T00:00:00Z" --endDate "2026-12-31T23:59:59Z"',
          'List posts for a specific date range'
        )
        .example(
          '$0 posts:list --customer "customer-id"',
          'List posts for a specific customer'
        );
    },
    listPosts as any
  )
  .command(
    'posts:delete <id>',
    'Delete one post (one channel). Other channels of the same group stay scheduled',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID to delete (the id field of posts:list)',
          type: 'string',
        })
        .example('$0 posts:delete abc123', 'Delete only post abc123, with its thread or comments')
        .epilogue('To delete a post from every channel it went to, use posts:delete-group <group>.');
    },
    deletePost as any
  )
  .command(
    'posts:delete-group <group>',
    'Delete a whole group: the post on every channel it went to',
    (yargs: Argv) => {
      return yargs
        .positional('group', {
          describe: 'Group ID (the group field of posts:list)',
          type: 'string',
        })
        .example('$0 posts:delete-group grp_9f8e7d6c', 'Delete every channel of group grp_9f8e7d6c');
    },
    deletePostGroup as any
  )
  .command(
    'posts:get <id>',
    'Read one post (one channel) in full: parts, media, alt text, cover, settings, tags, failure reason',
    (yargs: Argv) =>
      yargs
        .positional('id', { describe: 'Post ID (from posts:list)', type: 'string' })
        .example('$0 posts:get post-123', 'The input for posts:update'),
    getPost as any
  )
  .command(
    'posts:update <id>',
    'Change a scheduled, draft or failed post (one channel): send every part, changed or not',
    (yargs: Argv) =>
      yargs
        .positional('id', { describe: 'Post ID (from posts:list)', type: 'string' })
        .option('content', { alias: 'c', describe: 'Each part, like posts:create (the post, then its thread or comments)', type: 'string' })
        .option('media', { alias: 'm', describe: 'Comma-separated media URLs for the -c before it (from "posty upload")', type: 'string' })
        .option('alt', { describe: 'Alt text for the post\'s media (first -c), in -m order. Repeat once per file. Files sent again keep their alt text otherwise', type: 'string', array: true })
        .option('cover-frame', { describe: 'Video cover: the moment of the post\'s first video, in seconds', type: 'number' })
        .option('cover-image', { describe: 'Video cover picture (Instagram), a URL from "posty upload"', type: 'string' })
        .option('date', { alias: 's', describe: 'New publish date (as in posts:create). Leave out to keep the post\'s time', type: 'string' })
        .option('timezone', { describe: 'IANA timezone for a --date without offset', type: 'string' })
        .option('type', { alias: 't', describe: 'schedule, draft or now. Leave out: a draft stays a draft, anything else is scheduled', type: 'string', choices: ['schedule', 'draft', 'now'] })
        .option('settings', { describe: 'Platform settings JSON (as in posts:create). Leave out to keep them', type: 'string' })
        .option('json', { alias: 'j', describe: 'Path to a JSON body: {date, type, settings, parts:[{content, attachments, altText, cover}]} (the shape posts:get returns)', type: 'string' })
        .example('$0 posts:get post-123', 'Read it first')
        .example('$0 posts:update post-123 -c "New text" -m "$IMG" --alt "A red bicycle"', 'Change text and alt text, keep the time'),
    updatePost as any
  )
  .command(
    'posts:reschedule <id..>',
    'Move scheduled or draft posts to a new time; content unchanged (failed posts: posts:retry)',
    (yargs: Argv) =>
      yargs
        .positional('id', { describe: 'One or more post IDs (from posts:list)', type: 'string' })
        .option('date', { alias: 's', describe: 'New publish date (as in posts:create)', type: 'string', demandOption: true })
        .option('timezone', { describe: 'IANA timezone for a --date without offset', type: 'string' })
        .example('$0 posts:reschedule post-1 post-2 -s "2026-12-31 09:00" --timezone Europe/Budapest', 'Move two posts'),
    reschedulePosts as any
  )
  .command(
    'posts:retry <id..>',
    'Publish failed posts again, when a retry can work (Posty checks why each failed)',
    (yargs: Argv) =>
      yargs
        .positional('id', { describe: 'One or more failed post IDs (posts:list shows state ERROR and why)', type: 'string' })
        .option('date', { alias: 's', describe: 'When to retry (as in posts:create). Leave out for now', type: 'string' })
        .option('timezone', { describe: 'IANA timezone for a --date without offset', type: 'string' })
        .option('confirmed', { describe: 'Only after the answer asked for it and the user confirmed: the post is not already live, or the account problem is fixed', type: 'boolean', default: false })
        .example('$0 posts:retry post-123', 'Retry now; the answer says per post if it was not retried and what to fix'),
    retryPosts as any
  )
  .command(
    'posts:find-slot <id>',
    'Find the next free publishing slot for an integration',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Integration ID',
          type: 'string',
        })
        .example(
          '$0 posts:find-slot integration-123',
          'Returns {"date": "..."} — the next free datetime, usable as posts:create --date'
        );
    },
    findSlot as any
  )
  .command(
    'posts:missing <id>',
    'List available content from the provider for a post with missing release ID',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .example(
          '$0 posts:missing post-123',
          'Get available content to connect to a post'
        );
    },
    getMissingContent as any
  )
  .command(
    'posts:status <id>',
    'Change a post status between draft and schedule',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('status', {
          alias: 's',
          describe: 'New status: "draft" or "schedule"',
          type: 'string',
          choices: ['draft', 'schedule'],
          demandOption: true,
        })
        .example(
          '$0 posts:status post-123 --status draft',
          'Move a scheduled post back to draft (stops the running workflow)'
        )
        .example(
          '$0 posts:status post-123 --status schedule',
          'Schedule a draft post so it is queued for publishing'
        );
    },
    changePostStatus as any
  )
  .command(
    'posts:connect <id>',
    'Connect a post to its published content by updating the release ID',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('release-id', {
          describe: 'The platform-specific content ID to connect',
          type: 'string',
          demandOption: true,
        })
        .example(
          '$0 posts:connect post-123 --release-id "7321456789012345678"',
          'Connect a post to its published content'
        );
    },
    connectPost as any
  )
  .command(
    'integrations:list',
    'List all connected integrations',
    (yargs: Argv) => {
      return yargs
        .option('group', {
          describe: 'Filter integrations by group (customer) ID',
          type: 'string',
        })
        .example('$0 integrations:list', 'List all connected integrations')
        .example(
          '$0 integrations:list --group "customer-id"',
          'List integrations for a specific group'
        );
    },
    listIntegrations as any
  )
  .command(
    'integrations:groups',
    'List all groups (customers)',
    {},
    listGroups as any
  )
  .command(
    'integrations:settings <id>',
    'Get settings schema, rules, max length and tools for an integration',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Integration ID',
          type: 'string',
        })
        .example(
          '$0 integrations:settings youtube-456',
          'Get settings schema for a YouTube integration'
        )
        .example(
          '$0 integrations:settings instagram-123',
          'Get settings schema and tools for an Instagram integration'
        );
    },
    getIntegrationSettings as any
  )
  .command(
    'integrations:trigger <id> <method>',
    'Trigger an integration tool to fetch additional data',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Integration ID',
          type: 'string',
        })
        .positional('method', {
          describe: 'Method name from the "tools" array of integrations:settings',
          type: 'string',
        })
        .option('data', {
          alias: 'd',
          describe: 'Data to pass to the tool as JSON string',
          type: 'string',
        })
        .example(
          '$0 integrations:trigger instagram-123 audioSearch -d \'{"q":"lofi","type":"music"}\'',
          'Search Instagram audio for a Reel (the only tool on a supported channel)'
        );
    },
    triggerIntegrationTool as any
  )
  .command(
    'analytics:platform <id>',
    'Get analytics for a specific integration/channel',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Integration ID',
          type: 'string',
        })
        .option('days', {
          alias: ['d', 'date'],
          describe: 'Number of days to look back (default: 7)',
          type: 'string',
          default: '7',
        })
        .example(
          '$0 analytics:platform integration-123',
          'Get last 7 days of analytics'
        )
        .example(
          '$0 analytics:platform integration-123 -d 30',
          'Get last 30 days of analytics'
        );
    },
    getAnalytics as any
  )
  .command(
    'analytics:post <id>',
    'Get analytics for a specific post',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('days', {
          alias: ['d', 'date'],
          describe: 'Number of days to look back (default: 7)',
          type: 'string',
          default: '7',
        })
        .example(
          '$0 analytics:post post-123',
          'Get last 7 days of post analytics'
        )
        .example(
          '$0 analytics:post post-123 -d 30',
          'Get last 30 days of post analytics'
        );
    },
    getPostAnalytics as any
  )
  .command(
    'upload <file>',
    'Upload a media file; returns the URL to pass to posts:create -m',
    (yargs: Argv) => {
      return yargs
        .positional('file', {
          describe: 'File path to upload (jpeg/png/gif/webp/avif/bmp/tiff up to 10 MB, mp4 up to 1 GB)',
          type: 'string',
        })
        .example('$0 upload ./image.png', 'Upload an image; use the returned .path in posts:create -m');
    },
    uploadFile as any
  )
  .command(
    'upload:link',
    'Get a browser upload link for a file that is not on this machine (e.g. on a phone)',
    (yargs: Argv) => {
      return yargs.example(
        '$0 upload:link',
        'Returns {id, url, expiresAt}. Show the url to the person; they drop files on it, signed out. Then run upload:files <id>'
      );
    },
    createUploadLink as any
  )
  .command(
    'upload:files <id>',
    'List the files that arrived through an upload link; each .path goes to posts:create -m',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'The id returned by "posty upload:link"',
          type: 'string',
        })
        .example(
          '$0 upload:files kR3mQ7xP2nLa',
          'Returns {status, count, files:[{id,name,path,type}]}; status "empty" means nothing has arrived yet'
        );
    },
    listUploadLinkFiles as any
  )
  .command(
    'workspaces:list',
    'List the workspaces this credential can act on ("current" marks the active one)',
    {},
    listWorkspaces as any
  )
  .command(
    'workspaces:use <id>',
    'Make every following command act on this workspace',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Workspace id, from "posty workspaces:list"',
          type: 'string',
        })
        .example('$0 workspaces:use 3f2a…', 'Switch the CLI to that workspace');
    },
    useWorkspace as any
  )
  .command(
    'workspaces:current',
    'Show the workspace commands act on now',
    {},
    currentWorkspace as any
  )
  .command(
    'billing:plans',
    'Show the Posty plans: prices in forint, limits, the trial rule and the current tier',
    {},
    billingPlans as any
  )
  .command(
    'billing:subscribe',
    'Get a Stripe Checkout link for a plan. Nothing is charged; the subscriber opens the link and pays with their own wallet or card',
    (yargs: Argv) => {
      return yargs
        .option('tier', {
          describe: 'The plan: alap, pro, kreator or csapat (see "posty billing:plans")',
          type: 'string',
          demandOption: true,
        })
        .option('period', {
          describe: 'How often the plan renews',
          type: 'string',
          choices: ['monthly', 'yearly'],
          demandOption: true,
        })
        .option('open', {
          describe: 'Also open the link in this machine\'s browser',
          type: 'boolean',
          default: false,
        })
        .example(
          '$0 billing:subscribe --tier pro --period yearly',
          'Print the checkout link as JSON'
        )
        .example(
          '$0 billing:subscribe --tier pro --period yearly --open',
          'Print it and open it in the browser'
        );
    },
    billingSubscribe as any
  )
  .command(
    'billing:status',
    'Show the subscription state (none, trialing, active, past_due, read_only, cancelled) and any unpaid checkout',
    {},
    billingStatus as any
  )
  .command(
    'billing:manage',
    'Get a link to the Stripe billing portal (plan change, cancel, invoices, card)',
    (yargs: Argv) => {
      return yargs.option('open', {
        describe: 'Also open the link in this machine\'s browser',
        type: 'boolean',
        default: false,
      });
    },
    billingManage as any
  )
  .command(
    'fotoai:status',
    'Show whether FotoAI (fotoai.hu) is connected for the key owner, as whom, and the FotoAI credit balance',
    {},
    fotoAiStatus as any
  )
  .command(
    'fotoai:models',
    'List the FotoAI image and video models with their parameters and prices',
    (yargs: Argv) => {
      return yargs.option('category', {
        describe: 'Only image or only video models',
        type: 'string',
        choices: ['image', 'video'],
      });
    },
    fotoAiModels as any
  )
  .command(
    'fotoai:generate',
    "Price, and with --yes generate, an image or video with the key owner's own FotoAI credits; the result is saved into the media library",
    (yargs: Argv) => {
      return yargs
        .option('model', { alias: 'm', describe: 'A model id from "posty fotoai:models"', type: 'string', demandOption: true })
        .option('prompt', { alias: 'p', describe: 'What to generate', type: 'string', demandOption: true })
        .option('aspect', { describe: 'Aspect ratio, e.g. 1:1, 4:5, 9:16, 16:9', type: 'string' })
        .option('duration', { describe: 'Video length in seconds (video models)', type: 'number' })
        .option('resolution', { describe: 'Resolution, when the model offers one (e.g. 2K)', type: 'string' })
        .option('yes', { describe: 'Spend the credits. Without it only the price is shown', type: 'boolean', default: false })
        .option('wait', { describe: 'Wait up to this many seconds for the result', type: 'number', default: 0 })
        .option('idempotency-key', { describe: 'Reuse on a retry so nothing is charged twice', type: 'string' })
        .example('$0 fotoai:generate -m image.seedream-5-lite -p "kávé a teraszon" --aspect 4:5', 'Show the price only')
        .example('$0 fotoai:generate -m image.seedream-5-lite -p "kávé a teraszon" --aspect 4:5 --yes --wait 60', 'Generate and print the media paths');
    },
    fotoAiGenerate as any
  )
  .command(
    'fotoai:get <id>',
    'Show a FotoAI generation; once done, its outputs saved into the media library with paths for posts:create',
    (yargs: Argv) => {
      return yargs
        .positional('id', { describe: 'The generation id', type: 'string' })
        .option('wait', { describe: 'Wait up to this many seconds while it runs', type: 'number', default: 0 });
    },
    fotoAiGet as any
  )
  .command(
    'config:set <key> <value>',
    'Save a CLI setting to ~/.posty/config.json',
    (yargs: Argv) => {
      return yargs
        .positional('key', {
          describe: 'Setting name. Known: "timezone" (an IANA name), "workspace" (an id; prefer "posty workspaces:use")',
          type: 'string',
        })
        .positional('value', {
          describe: 'Setting value',
          type: 'string',
        })
        .example(
          '$0 config:set timezone Europe/Budapest',
          'Interpret dates written without an explicit offset in Budapest time'
        );
    },
    configSet as any
  )
  .command(
    'config:get [key]',
    'Show saved CLI settings (all, or one key)',
    (yargs: Argv) => {
      return yargs
        .positional('key', {
          describe: 'Setting name. Known: "timezone"',
          type: 'string',
        })
        .example('$0 config:get', 'Show all saved settings as JSON')
        .example('$0 config:get timezone', 'Show the saved timezone');
    },
    configGet as any
  )
  .command(
    'auth:login',
    'Authenticate using the OAuth2 device flow (opens a browser)',
    (yargs: Argv) => {
      return yargs
        .option('auth-server', {
          describe: 'Auth server URL (default: https://posty.hu/api)',
          type: 'string',
        })
        .example(
          '$0 auth:login',
          'Login via OAuth2 device flow'
        );
    },
    authLogin as any
  )
  .command(
    'auth:signup',
    'Create a NEW Posty account with a code sent to the e-mail address, and store its key. No free trial: the next step is billing:subscribe',
    (yargs: Argv) => {
      return yargs
        .option('email', {
          describe: 'E-mail address of the new account; the code is sent there',
          type: 'string',
          demandOption: true,
        })
        .option('code', {
          describe: 'The six-digit code from the e-mail (asked for when omitted on a terminal)',
          type: 'string',
        })
        .option('accept-terms', {
          describe: 'The person has read https://posty.hu/aszf and https://posty.hu/adatvedelem and agrees',
          type: 'boolean',
          default: false,
        })
        /*
          NOT --workspace: that is the global flag and takes a workspace ID
          (the middleware above turns it into POSTY_WORKSPACE). A name here
          under the same flag would be read as an id by every other command.
        */
        .option('workspace-name', {
          describe: 'Name of the new workspace (default: the part of the address before the @)',
          type: 'string',
        })
        .option('timezone', {
          describe: 'The person\'s IANA timezone for the account, e.g. Europe/Budapest (default: the one saved by config:set, else the system time zone)',
          type: 'string',
        })
        .option('language', {
          describe: 'Language of the e-mail and the account',
          type: 'string',
          choices: ['hu', 'en', 'de', 'cs'],
        })
        .option('api-url', {
          describe: 'API base URL (default: POSTY_API_URL, then https://posty.hu/api)',
          type: 'string',
        })
        .example(
          '$0 auth:signup --email anna@example.com',
          'Send the code, then ask for it and for the terms on the terminal'
        )
        .example(
          '$0 auth:signup --email anna@example.com --code 123456 --accept-terms --workspace-name "Anna Kávézó"',
          'Finish in one run (an agent, after the person read the code and agreed)'
        );
    },
    authSignup as any
  )
  .command(
    'auth:logout',
    'Remove stored OAuth2 credentials',
    {},
    authLogout as any
  )
  .command(
    'auth:status',
    'Show current authentication status and verify the credentials',
    {},
    authStatus as any
  )
  .demandCommand(1, 'Specify a command. Run "posty --help" for the list.')
  .strict()
  .help()
  .alias('h', 'help')
  .version()
  .alias('v', 'version')
  .wrap(Math.min(110, process.stdout.columns || 110))
  .epilogue(
    'Output contract: results are JSON on stdout; status and errors go to stderr. Every failure exits 1.\n\nAuthentication:\n  Device login: posty auth:login\n  API Key: export POSTY_API_KEY=your_api_key\n\nWorkspaces: a credential may reach several. "posty workspaces:list" shows them, "posty workspaces:use <id>" picks the one commands act on (or pass --workspace <id> / POSTY_WORKSPACE).\n\nDates: ALWAYS pass an explicit offset ("2026-12-31T12:00:00Z" / "+01:00"), or pass --timezone with an IANA name (e.g. Europe/Budapest). A date without either is resolved via POSTY_TIMEZONE, then the timezone saved by "posty config:set timezone" — and is an ERROR when none of those is set. Numeric offsets are never accepted as timezone values.\n\nFor more information, visit: https://posty.hu'
  )
  .parse();
