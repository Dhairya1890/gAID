import os
import re

directory = r'C:\Users\Priyanka Shahani\OneDrive\Desktop\projects\gAID\frontend\src'

class_replacements = {
    r'className="[^"]*page-header[^"]*"': 'className="flex justify-between items-center mb-lg border-b border-outline-variant pb-sm"',
    r'className="[^"]*card[^"]*"': 'className="bg-surface-container-lowest border border-outline-variant rounded p-md flex flex-col gap-sm shadow-sm hover:shadow-md transition-shadow"',
    r'className="[^"]*btn btn-primary[^"]*"': 'className="bg-primary text-on-primary font-label-md text-label-md px-md py-xs rounded hover:bg-primary-container hover:text-on-primary-container transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1 border-none"',
    r'className="[^"]*btn btn-ghost[^"]*"': 'className="bg-transparent text-on-surface-variant border border-outline-variant font-label-md text-label-md px-md py-xs rounded hover:bg-surface-variant hover:text-on-surface transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-1"',
    r'className="[^"]*badge badge-success[^"]*"': 'className="font-label-sm text-label-sm px-2 py-1 bg-primary-fixed text-on-primary-fixed rounded uppercase font-bold tracking-wider"',
    r'className="[^"]*badge badge-info[^"]*"': 'className="font-label-sm text-label-sm px-2 py-1 bg-surface-variant text-on-surface-variant rounded uppercase font-bold tracking-wider"',
    r'className="[^"]*badge badge-warning[^"]*"': 'className="font-label-sm text-label-sm px-2 py-1 bg-error-container text-on-error-container rounded uppercase font-bold tracking-wider"',
    r'<h2>': '<h2 className="font-headline-lg text-headline-lg text-on-surface mb-xs">',
    r'<h3>': '<h3 className="font-headline-md text-headline-md text-on-surface mb-xs">',
    r'<h4>': '<h4 className="font-headline-md text-headline-md text-on-surface mb-xs">',
    r'<p>': '<p className="font-body-md text-body-md text-on-surface mb-sm">',
    r'<table': '<table className="w-full text-left border-collapse"',
    r'<th': '<th className="border-b border-outline-variant p-sm font-label-md text-label-md text-on-surface-variant"',
    r'<td': '<td className="border-b border-outline-variant p-sm font-body-sm text-body-sm text-on-surface"',
    r'className="table-container"': 'className="w-full overflow-x-auto bg-surface-container-lowest border border-outline-variant rounded"',
    r'className="input"': 'className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary"',
    r'className="textarea"': 'className="w-full bg-surface-container-low border border-outline-variant rounded p-sm font-body-md text-on-surface focus:outline-none focus:border-primary min-h-[100px]"',
}

for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith(('.tsx', '.ts')):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            new_content = content
            for old, new in class_replacements.items():
                new_content = re.sub(old, new, new_content)
            
            if new_content != content:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f'Applied Tailwind replacements to {file}')
