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

for f in html_files:
    file_path = os.path.join(dir_path, f)
    with open(file_path, 'r', encoding='utf-8') as file:
        content = file.read()
    
    # Fix progress bars
    content = content.replace('class="bg-surface-variant h-1 rounded-full overflow-hidden"', 'class="w-full bg-surface-variant h-1 rounded-full overflow-hidden"')
    
    # Fix img tags
    content = content.replace('class="h-full object-cover"', 'class="w-full h-full object-cover"')
    
    with open(file_path, 'w', encoding='utf-8') as file:
        file.write(content)
    print(f"Fixed {f}")
