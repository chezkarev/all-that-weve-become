// Per-process ownership exception for this checkout; no global Git settings change.
import {realpathSync} from 'node:fs';
const count=Number(process.env.GIT_CONFIG_COUNT||0);
process.env[`GIT_CONFIG_KEY_${count}`]='safe.directory';
process.env[`GIT_CONFIG_VALUE_${count}`]=realpathSync('.').replaceAll('\\','/');
process.env.GIT_CONFIG_COUNT=String(count+1);
await import('file:///C:/Users/Cheska/.codex/plugins/cache/openai-curated-remote/sites/1.1.7/scripts/site-workflow.mjs');
