import {pathToFileURL} from 'node:url';import {resolve as pathResolve} from 'node:path';
export async function resolve(specifier,context,next){
 const match=specifier.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/shuma-fujita\/komorebi-(engine|world)@([0-9a-f]{40})\/(.*)$/);
 if(match){const expected=match[1]==='engine'?'341f350ca85f7cf095bdd1c725d99e82c58b5ec0':'c638a550a70f2e933ee29ba8324ddbc6a87d24c4';if(match[1]==='engine'&&match[2]==='396cc0a8b9ed0c19948e972df481989b8d17b975')return next(pathToFileURL(pathResolve('.engine-legacy-ci',match[3])).href,context);if(match[1]==='engine'&&match[2]==='973b8d8351a3ff8e5c430fcbdc148461e1118e31')return next(pathToFileURL(pathResolve('.engine-physical-ci',match[3])).href,context);if(match[2]!==expected)throw Error('Unpinned '+specifier);return next(pathToFileURL(pathResolve('.'+match[1]+'-ci',match[3])).href,context);}
 return next(specifier,context);
}
