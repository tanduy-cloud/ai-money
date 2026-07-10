const fs = require('fs');
let appCode = fs.readFileSync('src/App.tsx', 'utf8');

const passPropsCode = `
        onSaveSecuritySettings={handleSaveSecuritySettings}
        startupSettings={startupSettings}
        onSaveStartupSettings={setStartupSettings}
        bankSettings={bankSettings}
`;
appCode = appCode.replace(/onSaveSecuritySettings=\{handleSaveSecuritySettings\}\n[\s]*bankSettings=\{bankSettings\}/, passPropsCode);
fs.writeFileSync('src/App.tsx', appCode);
