const fs = require('fs');

let code = fs.readFileSync('src/components/CharacterView.tsx', 'utf8');

// Layer 1
code = code.replace(
  "className={`w-full h-full object-cover opacity-50 blur-[15px] ${isLandscape ? 'w-[200%] max-w-none' : ''}`}",
  "className={`w-full h-full object-cover object-top opacity-50 blur-[15px]`}"
);

// Layer 2 width/maxWidth
code = code.replace("width: isLandscape ? '200%' : '100%',", "width: '100%',");
code = code.replace("maxWidth: isLandscape ? 'none' : '100%',", "maxWidth: '100%',");

// Add object-top to Layer 2 as well, maybe object-center for landscape
code = code.replace(
  "className=\"absolute inset-0 object-cover origin-bottom filter saturate-[1.1] brightness-[1.1]\"",
  "className=\"absolute inset-0 w-full h-full object-cover object-top origin-bottom filter saturate-[1.1] brightness-[1.1]\""
);

fs.writeFileSync('src/components/CharacterView.tsx', code);
