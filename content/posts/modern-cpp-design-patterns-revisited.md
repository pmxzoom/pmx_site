---
title: "Modern C++ Design Patterns Revisited: Beyond Raw Pointers"
slug: "modern-cpp-design-patterns-revisited"
date: "2026-12-08"
category: "Architecture"
tags: [cpp, design-patterns, gof, architecture]
featured: true
readMinutes: 6
excerpt: "How classic Gang of Four patterns evolve in C++20/23 using value semantics, std::variant, smart pointers, and concepts—without sacrificing clarity."
highlights: ["Replace raw owning pointers with std::unique_ptr and value semantics", "Use std::variant and std::visit for closed Visitor hierarchies", "Model Strategy and Command cleanly with concepts and std::function"]
---

The classic *Design Patterns* catalog (1994) was written in an era dominated by heap-allocated objects, manual `new`/`delete`, and deep inheritance trees. While the underlying architectural problems remain timeless, **modern C++20 and C++23** offer dramatically safer and faster idioms for expressing the same intent.

## 1. Ownership First: Smart Pointers Over Raw Pointers

In legacy C++ textbooks, patterns like **Factory Method**, **Composite**, and **Bridge** often return raw `Product*` pointers, leaving ownership ambiguous. In modern C++, ownership belongs directly in the function signature.

```cpp
class Transport {
public:
  virtual ~Transport() = default;
  virtual void send(std::string_view payload) = 0;
};

class TransportFactory {
public:
  virtual ~TransportFactory() = default;
  virtual std::unique_ptr<Transport> create() const = 0;
};
```

> [!TIP]
> Default to `std::unique_ptr<T>` for polymorphic factories. Promote to `std::shared_ptr<T>` only when multiple subsystems genuinely share non-deterministic lifetimes.

## 2. Closed Hierarchies: Visitor via `std::variant`

The classic **Visitor** pattern relies on double dispatch (`accept` calling `visit`). It shines when operations change frequently, but adding a new concrete type touches every visitor interface.

When the set of node types is closed—such as AST tokens, protocol frames, or state machine states—`std::variant` paired with `std::visit` eliminates virtual table overhead and boilerplate completely:

```cpp
struct Literal { double value; };
struct Add { std::size_t lhs, rhs; };
using Expr = std::variant<Literal, Add>;

template <class... Ts>
struct Overloaded : Ts... { using Ts::operator()...; };

double evaluate(const Expr& expr) {
  return std::visit(Overloaded{
    [](const Literal& lit) { return lit.value; },
    [](const Add& add) { return static_cast<double>(add.lhs + add.rhs); }
  }, expr);
}
```

## 3. Compile-Time Strategy with Concepts

Runtime polymorphism (`virtual` dispatch) is essential when strategies are chosen dynamically from configuration files or user input. However, when the strategy is fixed at compile time—such as a hash policy, allocator, or compression codec—**C++20 concepts** express the contract without vtable indirection:

```cpp
template <typename S>
concept PricingPolicy = requires(const S& s, double base) {
  { s.apply(base) } -> std::convertible_to<double>;
};

template <PricingPolicy Policy>
class CheckoutEngine {
  Policy policy_;
public:
  explicit CheckoutEngine(Policy p) : policy_(std::move(p)) {}
  double total(double subtotal) const { return policy_.apply(subtotal); }
};
```

## Summary Matrix

| Classic Pattern | Legacy C++ Idiom | Modern C++20/23 Idiom |
| --- | --- | --- |
| Factory Method | `Product* create()` | `std::unique_ptr<Product> create()` |
| Observer | Raw `Observer*` vector | `std::weak_ptr<Observer>` or signal slots |
| Visitor | Double dispatch `accept()` | `std::variant` + `std::visit` |
| Strategy | Abstract base class | Concepts or `std::move_only_function` |
| Bridge (Pimpl) | Raw `Impl*` + manual destructor | `std::unique_ptr<Impl>` |

You can browse all 23 classic C++ patterns side-by-side in the [interactive GoF Reference](/patterns/).
