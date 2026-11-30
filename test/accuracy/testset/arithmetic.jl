# Test the accuracy of twofloat's arithmetic functions
# Function inputs/outputs dataset is created by /test/accuracy/pre/arithmetic.ts

# Error bounds:
# - Formally proven: see paper from Joldes et al. (2017)
# - Other: adjusted empirically from worst case results

json = read("$(dirname(@__DIR__))/pre/output/arithmetic.json", String)
testset = JSON.parse(json, TestSet; null=NaN)

args_list = testset.argsList
fn_output = testset.fnOutput

merge!(coverage, OrderedDict(keys(fn_output) .=> false))

@testset verbose=verbose "Error-Free Transforms" begin

    @testset "split" begin
        _test(Dict(
            "fn" => "split",
            "args" => args_list.op1,
            "rel_err_bound" => 0,
            "compute" => x -> big(x)
        ))
    end

    @testset "normalize/fast2Sum" begin
        _test(Dict(
            "fn" => "normalize",
            "args" => args_list.op11,
            "rel_err_bound" => 0,
            "compute" => (x, y) -> big(x) + big(y)
        ))
    end

    @testset "fast2Diff" begin
        _test(Dict(
            "fn" => "fast2Diff",
            "args" => args_list.op11,
            "rel_err_bound" => 0,
            "compute" => (x, y) -> big(x) - big(y)
        ))
    end

    @testset "add11" begin
        _test(Dict(
            "fn" => "add11",
            "args" => args_list.op11,
            "rel_err_bound" => 0,
            "compute" => (x, y) -> big(x) + big(y)
        ))
    end

    @testset "sub11" begin
        _test(Dict(
            "fn" => "sub11",
            "args" => args_list.op11,
            "rel_err_bound" => 0,
            "compute" => (x, y) -> big(x) - big(y)
        ))
    end

    @testset "mul11" begin
        _test(Dict(
            "fn" => "mul11",
            "args" => args_list.op11,
            "rel_err_bound" => 0,
            "compute" => (x, y) -> big(x) * big(y)
        ))
    end
end

@testset verbose=verbose "Addition" begin
    @testset "add21" begin
        _test(Dict(
            "fn" => "add21",
            "args" => args_list.op21,
            "rel_err_bound" => 2u^2,
            "compute" => ((xhi, xlo), y) -> big(xhi) + big(xlo) + big(y)
        ))
    end

    @testset "add22" begin
        _test(Dict(
            "fn" => "add22",
            "args" => args_list.op22,
            "rel_err_bound" => 3u^2 + 13u^3,
            "compute" => ((xhi,xlo),(yhi,ylo)) -> big(xhi) + big(yhi) + big(xlo) + big(ylo)
        ))
    end

    @testset "sum1" begin
        _test(Dict(
            "fn" => "sum1",
            "args" => args_list.opa1,
            "rel_err_bound" => big(2.0)^-88,
            "compute" => list -> sum(big.(list))
        ))
    end

    @testset "sum2" begin
        _test(Dict(
            "fn" => "sum2",
            "args" => args_list.opa2,
            "rel_err_bound" => big(2.0)^-88,
            "compute" => list -> sum(map(((hi, lo),) -> big(hi) + big(lo), list))
        ))
    end
end

@testset verbose=verbose "Subtraction" begin

    @testset "sub12" begin
        _test(Dict(
            "fn" => "sub12",
            "args" => args_list.op12,
            "rel_err_bound" => 2u^2,
            "proven" => true,
            "compute" => (x, (yhi, ylo)) -> big(x) - (big(yhi) + big(ylo))
        ))
    end

    @testset "sub21" begin
        _test(Dict(
            "fn" => "sub21",
            "args" => args_list.op21,
            "rel_err_bound" => 2u^2,
            "compute" => ((xhi, xlo), y) -> big(xhi) + big(xlo) - big(y)
        ))
    end

    @testset "sub22" begin
        _test(Dict(
            "fn" => "sub22",
            "args" => args_list.op22,
            "rel_err_bound" => 3u^2 + 13u^3,
            "compute" => ((xhi,xlo),(yhi,ylo)) -> big(xhi) - big(yhi) + big(xlo) - big(ylo)
        ))
    end
end

@testset verbose=verbose "Multiplication" begin
    @testset "mul21" begin
        _test(Dict(
            "fn" => "mul21",
            "args" => args_list.op21,
            "rel_err_bound" => 1.5u^2 + 4u^3,
            "compute" => ((xhi, xlo), y) -> (big(xhi) + big(xlo)) * big(y)
        ))
    end

    @testset "mul22" begin
        _test(Dict(
            "fn" => "mul22",
            "args" => args_list.op22,
            "rel_err_bound" => 5u^2,
            "compute" => ((xhi,xlo),(yhi,ylo)) -> (big(xhi) + big(xlo)) * (big(yhi) + big(ylo))
        ))
    end

    @testset "prod1" begin
        _test(Dict(
            "fn" => "prod1",
            "args" => args_list.opa1,
            "rel_err_bound" => big(2.0)^-88,
            "compute" => list -> prod(big.(list))
        ))
    end

    @testset "prod2" begin
        _test(Dict(
            "fn" => "prod2",
            "args" => args_list.opa2,
            "rel_err_bound" => big(2.0)^-88,
            "compute" => list -> prod(map(((hi, lo),) -> big(hi) + big(lo), list))
        ))
    end
end

@testset verbose=verbose "Division" begin
    @testset "div11" begin
        _test(Dict(
            "fn" => "div11",
            "args" => args_list.op11,
            "rel_err_bound" => 3u^2,
            "compute" => (x, y) -> big(x) / big(y)
        ))
    end

    @testset "div12" begin
        _test(Dict(
            "fn" => "div12",
            "args" => args_list.op12,
            "rel_err_bound" => 15u^2 + 56u^3,
            "bound_str" => "15u² + 56u³",
            "proven" => true,
            "compute" => (x, (yhi, ylo)) -> big(x) / (big(yhi) + big(ylo))
        ))
    end

    @testset "div21" begin
        _test(Dict(
            "fn" => "div21",
            "args" => args_list.op21,
            "rel_err_bound" => 3u^2,
            "compute" => ((xhi, xlo), y) -> (big(xhi) + big(xlo)) / big(y)
        ))
    end

    @testset "div22" begin
        _test(Dict(
            "fn" => "div22",
            "args" => args_list.op22,
            "rel_err_bound" => 15u^2 + 56u^3,
            "compute" => ((xhi,xlo),(yhi,ylo)) -> (big(xhi) + big(xlo)) / (big(yhi) + big(ylo))
        ))
    end

    @testset "inv1" begin
        _test(Dict(
            "fn" => "inv1",
            "args" => args_list.op1,
            "rel_err_bound" => 3u^2,
            "compute" => (x) -> inv(big(x))
        ))
    end

    @testset "inv2" begin
        _test(Dict(
            "fn" => "inv2",
            "args" => args_list.op2,
            "rel_err_bound" => 15u^2 + 56u^3,
            "compute" => ((xhi,xlo),) -> inv(big(xhi) + big(xlo))
        ))
    end
end
