<?php

declare(strict_types=1);

class Router
{
    /** @var array<int, array{method:string, regex:string, handler:array, params:string[]}> */
    private array $routes = [];

    public function get(string $pattern, array $handler): self
    {
        return $this->add('GET', $pattern, $handler);
    }

    public function post(string $pattern, array $handler): self
    {
        return $this->add('POST', $pattern, $handler);
    }

    public function put(string $pattern, array $handler): self
    {
        return $this->add('PUT', $pattern, $handler);
    }

    public function patch(string $pattern, array $handler): self
    {
        return $this->add('PATCH', $pattern, $handler);
    }

    public function delete(string $pattern, array $handler): self
    {
        return $this->add('DELETE', $pattern, $handler);
    }

    public function add(string $method, string $pattern, array $handler): self
    {
        $params = [];
        $segments = explode('/', trim($pattern, '/'));
        $regex = '';
        foreach ($segments as $segment) {
            $regex .= '/';
            if (preg_match('/^\{([A-Za-z_][A-Za-z0-9_]*)\}$/', $segment, $m)) {
                $params[] = $m[1];
                $regex .= '(?P<' . $m[1] . '>[^/]+)';
            } else {
                $regex .= preg_quote($segment, '#');
            }
        }
        if ($regex === '') {
            $regex = '/';
        }

        $this->routes[] = [
            'method' => strtoupper($method),
            'regex' => '#^' . $regex . '$#',
            'handler' => $handler,
            'params' => $params,
        ];
        return $this;
    }

    public function dispatch(string $method, string $path): void
    {
        $method = strtoupper($method);
        $pathMatched = false;

        foreach ($this->routes as $route) {
            if (!preg_match($route['regex'], $path, $matches)) {
                continue;
            }
            $pathMatched = true;
            if ($route['method'] !== $method) {
                continue;
            }

            $params = [];
            foreach ($route['params'] as $param) {
                $params[$param] = isset($matches[$param]) ? rawurldecode($matches[$param]) : null;
            }

            $handler = $route['handler'];
            if (is_array($handler) && count($handler) === 2 && is_string($handler[0])) {
                $class = $handler[0];
                if (!class_exists($class)) {
                    throw new RuntimeException("Controller not found: {$class}");
                }
                $controller = new $class();
                $action = $handler[1];
                if (!method_exists($controller, $action)) {
                    throw new RuntimeException("Action not found: {$class}::{$action}");
                }
                $controller->$action($params);
                return;
            }
        }

        if ($pathMatched) {
            throw new HttpException('Method not allowed for this endpoint.', 405);
        }
        throw new HttpException('Endpoint not found.', 404);
    }
}
