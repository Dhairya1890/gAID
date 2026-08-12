import os

directory = r'C:\Users\Priyanka Shahani\OneDrive\Desktop\projects\gAID\frontend\src'

fixes = {
    '</table className="w-full text-left border-collapse">': '</table>',
    '</th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant">': '</th>',
    '</td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface">': '</td>',
    '</h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">': '</h2>',
    '</h3 className="font-headline-md text-headline-md text-on-surface mb-xs">': '</h3>',
    '</h4 className="font-headline-md text-headline-md text-on-surface mb-xs">': '</h4>',
    '</p className="font-body-md text-body-md text-on-surface mb-sm">': '</p>'
}

for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith(('.tsx', '.ts')):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            new_content = content
            for old, new in fixes.items():
                new_content = new_content.replace(old, new)
            
            if new_content != content:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f'Fixed broken tags in {file}')
