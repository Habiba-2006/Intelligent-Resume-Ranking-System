const fs=require('fs');
(async()=>{const b=fs.readFileSync(0);const text=process.argv[2]==='.pdf'?(await require('pdf-parse')(b)).text:(await require('mammoth').extractRawText({buffer:b})).value;process.stdout.write(text);})().catch(()=>{process.exitCode=1});
