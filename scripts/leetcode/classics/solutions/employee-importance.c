int getImportance(struct Employee** employees, int employeesSize, int id) {
    int total = 0;
    for (int i = 0; i < employeesSize; i++) {
        if (employees[i]->id != id) continue;
        total = employees[i]->importance;
        for (int j = 0; j < employees[i]->subordinatesSize; j++) total += getImportance(employees, employeesSize, employees[i]->subordinates[j]);
    }
    return total;
}
