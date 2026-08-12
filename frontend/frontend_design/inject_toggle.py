import os

html_files = [
    'dashboard.html',
    'aiWorkforceHub.html',
    'approvalRequired.html',
    'auditTrail.html',
    'commandCenter.html',
    'settings.html',
    'workflowExecution.html'
]
dir_path = r'C:\Users\Priyanka Shahani\OneDrive\Desktop\projects\gAID\frontend\frontend_design'

btn_html = '''
<button id="sidebar-toggle" onclick="toggleSidebar()" class="text-on-surface hover:text-primary transition-colors focus:outline-none flex items-center justify-center mr-4">
<span class="material-symbols-outlined" data-icon="menu">menu</span>
</button>
'''

for f in html_files:
    file_path = os.path.join(dir_path, f)
    with open(file_path, 'r', encoding='utf-8') as file:
        content = file.read()
    
    if 'id="sidebar-toggle"' not in content:
        header_start = content.find('id="header"')
        if header_start != -1:
            div_start = content.find('<div', header_start)
            if div_start != -1:
                div_close = content.find('>', div_start)
                if div_close != -1:
                    content = content[:div_close+1] + btn_html + content[div_close+1:]
                    with open(file_path, 'w', encoding='utf-8') as file_out:
                        file_out.write(content)
                    print(f"Added toggle button to {f}")
