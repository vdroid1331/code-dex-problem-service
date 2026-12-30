function getImportance(employees, id) {
    const byId = new Map(employees.map((employee) => [employee.id, employee]));
    const total = (id) => byId.get(id).subordinates.reduce((sum, other) => sum + total(other), byId.get(id).importance);
    return total(id);
}
