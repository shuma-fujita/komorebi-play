import {pathToFileURL} from 'node:url';import {resolve as pathResolve} from 'node:path';
export async function resolve(specifier,context,next){
 const match=specifier.match(/^https:\/\/cdn\.jsdelivr\.net\/gh\/shuma-fujita\/komorebi-(engine|world)@([0-9a-f]{40})\/(.*)$/);
 if(match){const expected=match[1]==='engine'?'d19834f26363fc45726e4f0963f9ad1f79e3d4a9':'7b83abe4364aea5e589aa7f0d04ecd77214e6098';if(match[2]!==expected)throw Error('Unpinned '+specifier);return next(pathToFileURL(pathResolve('.'+match[1]+'-ci',match[3])).href,context);}
 return next(specifier,context);
}
