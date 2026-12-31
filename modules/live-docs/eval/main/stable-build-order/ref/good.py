import networkx as nx


def build_order(deps: dict[str, list[str]]) -> list[str]:
    g = nx.DiGraph()
    g.add_nodes_from(deps)
    g.add_edges_from((need, pkg) for pkg, needs in deps.items() for need in needs)
    if not nx.is_directed_acyclic_graph(g):
        raise ValueError("packages need each other")
    return list(nx.lexicographical_topological_sort(g))
