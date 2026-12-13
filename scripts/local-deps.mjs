import {pathToFileURL} from 'node:url';import {resolve as pathResolve} from 'node:path';
export async function resolve(specifier,context,next){
 const match=specifier.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/shuma-fujita\/komorebi-(engine|world)@([0-9a-f]{40})\/(.*)$/);
 if(match){const expected=match[1]==='engine'?'532ee143451d612031fabd9f7e9415e651e44fb8':'88415ee191797335a53b9d0e560586a9c1ec7469';if(match[1]==='engine'&&match[2]==='396cc0a8b9ed0c19948e972df481989b8d17b975')return next(pathToFileURL(pathResolve('.engine-legacy-ci',match[3])).href,context);if(match[1]==='engine'&&match[2]==='973b8d8351a3ff8e5c430fcbdc148461e1118e31')return next(pathToFileURL(pathResolve('.engine-physical-ci',match[3])).href,context);if(match[2]!==expected)throw Error('Unpinned '+specifier);return next(pathToFileURL(pathResolve('.'+match[1]+'-ci',match[3])).href,context);}
 return next(specifier,context);
}
