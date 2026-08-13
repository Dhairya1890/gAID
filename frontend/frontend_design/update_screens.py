import os
import re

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

emoji_pattern = re.compile(
    u"(\ud83d[\ude00-\ude4f])|"  # emoticons
    u"(\ud83c[\udf00-\uffff])|"  # symbols & pictographs (1 of 2)
    u"(\ud83d[\u0000-\uddff])|"  # symbols & pictographs (2 of 2)
    u"(\ud83d[\ude80-\udeff])|"  # transport & map symbols
    u"(\ud83c[\udde0-\uddff])|"  # flags (iOS)
    u"[\U00010000-\U0010ffff]"
)

for f in html_files:
    file_path = os.path.join(dir_path, f)
    with open(file_path, 'r', encoding='utf-8') as file:
        content = file.read()
    
    # Header modifications
    content = re.sub(r'(<header\s+class="[^"]*)(")', r'\1 transition-all duration-300" id="header"', content, count=1)
    content = re.sub(r'\bw-full\s+', r'', content)
    content = content.replace('width-[calc(100%-280px)]', 'w-[calc(100%-280px)]')
    
    # Nav modifications
    content = re.sub(r'(<nav\s+class="[^"]*)(")', r'\1 transition-transform duration-300" id="sidebar"', content, count=1)
    
    # Main modifications
    content = re.sub(r'(<main\s+class="[^"]*)(")', r'\1 transition-all duration-300" id="main-content"', content, count=1)
    
    # Add toggle button
    old_logo_html = r'<div class="flex items-center gap-sm">\s*<span class="font-headline-md'
    new_logo_html = '''<div class="flex items-center gap-sm">
<button id="sidebar-toggle" onclick="toggleSidebar()" class="text-on-surface hover:text-primary transition-colors focus:outline-none flex items-center justify-center">
<span class="material-symbols-outlined" data-icon="menu">menu</span>
</button>
<span class="font-headline-md'''
    content = re.sub(old_logo_html, new_logo_html, content)
    
    # Remove emojis
    content = emoji_pattern.sub(r'', content)
    
    # Append JS script
    script_html = '''
<script>
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    const main = document.getElementById('main-content');
    const header = document.getElementById('header');
    
    sidebar.classList.toggle('-translate-x-full');
    main.classList.toggle('ml-[280px]');
    main.classList.toggle('ml-0');
    header.classList.toggle('ml-[280px]');
    header.classList.toggle('ml-0');
    header.classList.toggle('w-[calc(100%-280px)]');
    header.classList.toggle('w-full');
}
</script>
</body>'''
    content = content.replace('</body>', script_html)
    
    with open(file_path, 'w', encoding='utf-8') as file:
        file.write(content)
    print(f"Updated {f}")
