import os
import re

directory = r'C:\Users\Priyanka Shahani\OneDrive\Desktop\projects\gAID\frontend\src'

for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith(('.tsx', '.ts')):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
            
            new_content = re.sub(r"import\s+['\"].*\.css['\"];?", "", content)
            
            if new_content != content:
                with open(path, 'w', encoding='utf-8') as f:
                    f.write(new_content)
                print(f'Removed css import from {file}')
