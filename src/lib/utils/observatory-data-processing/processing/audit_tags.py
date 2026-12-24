#!/usr/bin/env python3

import json

def audit_classifications():
    """Check all existing classifications for tag structure issues."""
    with open('src/lib/data/observatory-derived/classifications/plugin-classifications.json', 'r') as f:
        classifications = json.load(f)

    plugins_with_issues = []
    
    for plugin_id, data in classifications.items():
        # Check if tags exist and are a flat array of strings
        if 'tags' not in data:
            plugins_with_issues.append((plugin_id, "missing tags"))
            continue
            
        tags = data['tags']
        if not isinstance(tags, list):
            plugins_with_issues.append((plugin_id, f"tags not a list: {type(tags)}"))
            continue
            
        for tag in tags:
            if not isinstance(tag, str):
                plugins_with_issues.append((plugin_id, f"non-string tag: {tag}"))
                break

    if plugins_with_issues:
        print(f"Found {len(plugins_with_issues)} plugins with tag issues:")
        for plugin_id, issue in plugins_with_issues:
            print(f"  - {plugin_id}: {issue}")
        
        # Create a comma-separated list for easy use with classification script
        plugin_list = ",".join(id for id, _ in plugins_with_issues)
        print("\nTo reclassify these plugins, run:")
        print(f"python classify_new_plugins.py --plugins={plugin_list}")
    else:
        print("No tag structure issues found!")

if __name__ == "__main__":
    audit_classifications()
