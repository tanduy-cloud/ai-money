const fs = require('fs');

let appCode = fs.readFileSync('src/App.tsx', 'utf8');

const startupSettingsCode = `
  const [startupSettings, setStartupSettings] = useState({
    playGreeting: true,
    readGreeting: true,
    logoGlow: true,
    onlineStatus: true,
    startupSound: false,
  });
`;

appCode = appCode.replace(/const \[securitySettings,/, startupSettingsCode + '\n  const [securitySettings,');

const passPropsCode = `
                            onSaveSecuritySettings={setSecuritySettings}
                            startupSettings={startupSettings}
                            onSaveStartupSettings={setStartupSettings}
                            bankSettings={bankSettings}
`;

appCode = appCode.replace(/onSaveSecuritySettings=\{setSecuritySettings\}\n[\s]*bankSettings=\{bankSettings\}/, passPropsCode);

fs.writeFileSync('src/App.tsx', appCode);

