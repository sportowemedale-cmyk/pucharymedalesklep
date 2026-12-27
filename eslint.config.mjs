import next from 'eslint-config-next/core-web-vitals'
import ts from 'eslint-config-next/typescript'
const config=[...next,...ts,{rules:{
 '@next/next/no-img-element':'off',
 'react-hooks/set-state-in-effect':'warn',
 'react-hooks/purity':'warn'
}},{ignores:['.next/**','node_modules/**','next-env.d.ts']}]
export default config
