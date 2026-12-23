const fs=require('fs'),vm=require('vm'),path=require('path');
const dir=path.join(__dirname,'..','src');
const files=fs.readdirSync(dir).filter(f=>/^\d\d-.*\.js$/.test(f)&&parseInt(f)<(global.MAXF||80)).sort();
for(const f of files) vm.runInThisContext(fs.readFileSync(path.join(dir,f),'utf8'),{filename:f});
