import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { rolldown } from 'rolldown';

const output = '.cache/google-form';
await mkdir(output,{recursive:true});
const bundle = await rolldown({ input:'scripts/google-public-form.ts', platform:'browser', transform:{target:'es2019'} });
try {
  const compiled = await bundle.generate({format:'iife',name:'PortfolioPublicForm',minify:true});
  const handler = await readFile('scripts/google-mail.gs','utf8');
  await writeFile(`${output}/Code.gs`, `${compiled.output[0].code}\n${handler}`);
} finally {
  await bundle.close();
}
